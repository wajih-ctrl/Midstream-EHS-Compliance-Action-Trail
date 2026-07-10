'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAppStore } from '@/lib/store';
import type { RequirementCategory, RiskLevel } from '@/lib/types';
import { ArrowLeft, ClipboardCheck } from 'lucide-react';

const CATEGORIES: RequirementCategory[] = ['Process Safety Information','Mechanical Integrity','Operating Procedures','Emergency Response','Training/Competency','Management of Change','Audit/Inspection','Equipment Documentation','Field Verification','Regulatory Compliance'];

export default function NewAuditFindingPage() {
  const router = useRouter();
  const { sites, users, currentUser, addAuditFinding } = useAppStore();
  const [form,setForm]=useState({auditName:'2026 Internal EHS Compliance Audit',title:'',siteId:'',assetId:'',requirementCategory:'Audit/Inspection' as RequirementCategory,findingDescription:'',riskLevel:'medium' as RiskLevel,evidenceNeeded:'Document, Field Verification',owner:'',dueDate:'',reviewer:currentUser.name,auditDate:new Date().toISOString().slice(0,10)});
  const [error,setError]=useState('');
  const site=sites.find(s=>s.id===form.siteId);
  const update=(key:string,value:string)=>setForm(prev=>({...prev,[key]:value}));
  function submit(){
    if(!form.title||!form.siteId||!form.findingDescription||!form.owner||!form.dueDate){setError('Complete the title, site, description, owner, and due date.');return;}
    const id=`AF-2026-${String(Date.now()).slice(-4)}`;
    addAuditFinding({...form,id,evidenceNeeded:form.evidenceNeeded.split(',').map(v=>v.trim()).filter(Boolean),closeoutStatus:'Open'});
    router.push('/audit-findings');
  }
  return <AppShell breadcrumbs={[{label:'Audit Findings',href:'/audit-findings'},{label:'Log Finding'}]}><div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5"><div className="flex items-start gap-3"><Button variant="ghost" size="icon" onClick={()=>router.back()}><ArrowLeft className="h-4 w-4"/></Button><div><h1 className="text-xl font-bold">Log Audit Finding</h1><p className="text-sm text-muted-foreground">Capture an auditable finding and assign its follow-up.</p></div></div><div className="bg-card border rounded-lg p-5 grid sm:grid-cols-2 gap-4">
    <div className="sm:col-span-2"><Label>Finding title</Label><Input className="mt-1" value={form.title} onChange={e=>update('title',e.target.value)}/></div>
    <div><Label>Audit</Label><Input className="mt-1" value={form.auditName} onChange={e=>update('auditName',e.target.value)}/></div><div><Label>Audit date</Label><Input type="date" className="mt-1" value={form.auditDate} onChange={e=>update('auditDate',e.target.value)}/></div>
    <div><Label>Site</Label><select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.siteId} onChange={e=>{update('siteId',e.target.value);update('assetId','')}}><option value="">Select site</option>{sites.map(s=><option key={s.id} value={s.id}>{s.siteCode} - {s.name}</option>)}</select></div><div><Label>Asset</Label><select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.assetId} onChange={e=>update('assetId',e.target.value)}><option value="">Select asset</option>{site?.assets.map(a=><option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</select></div>
    <div><Label>Requirement</Label><select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.requirementCategory} onChange={e=>update('requirementCategory',e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div><div><Label>Risk</Label><select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.riskLevel} onChange={e=>update('riskLevel',e.target.value)}>{['critical','high','medium','low'].map(r=><option key={r}>{r}</option>)}</select></div>
    <div className="sm:col-span-2"><Label>Description</Label><Textarea className="mt-1 min-h-24" value={form.findingDescription} onChange={e=>update('findingDescription',e.target.value)}/></div><div className="sm:col-span-2"><Label>Evidence needed</Label><Input className="mt-1" value={form.evidenceNeeded} onChange={e=>update('evidenceNeeded',e.target.value)}/></div>
    <div><Label>Owner</Label><select className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.owner} onChange={e=>update('owner',e.target.value)}><option value="">Assign owner</option>{users.map(u=><option key={u.id}>{u.name}</option>)}</select></div><div><Label>Due date</Label><Input type="date" className="mt-1" value={form.dueDate} onChange={e=>update('dueDate',e.target.value)}/></div>
    {error&&<p className="sm:col-span-2 text-sm text-red-600">{error}</p>}<div className="sm:col-span-2 flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={()=>router.back()}>Cancel</Button><Button onClick={submit}><ClipboardCheck className="h-4 w-4 mr-1"/>Save Finding</Button></div>
  </div></div></AppShell>;
}
