'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAppStore } from '@/lib/store';
import type { EvidenceType, Priority } from '@/lib/types';
import { ArrowLeft, CheckCircle2, Paperclip, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const EVIDENCE_TYPES: EvidenceType[] = ['Photo', 'Document', 'Inspection Note', 'Engineer Sign-Off', 'Updated Drawing', 'Datasheet', 'Field Verification'];

export default function NewCorrectiveActionPage() {
  const router = useRouter();
  const { psiGaps, auditFindings, sites, users, currentUser, addCorrectiveAction } = useAppStore();
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    title: '', description: '', linkedPSIGapId: '', linkedAuditFindingId: '', linkedSiteId: '', linkedAssetId: '',
    owner: '', dueDate: '', priority: 'Medium' as Priority, nextStep: '', requiredEvidence: [] as EvidenceType[], attachment: '',
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gapId = params.get('gap') || '';
    const noteTitle = params.get('title') || '';
    const gap = psiGaps.find(item => item.id === gapId);
    if (gap || noteTitle) {
      setForm(prev => ({
        ...prev,
        title: noteTitle || `Resolve ${gap?.title || 'compliance issue'}`,
        description: gap?.description || prev.description,
        linkedPSIGapId: gapId,
        linkedSiteId: gap?.siteId || params.get('site') || prev.linkedSiteId,
        linkedAssetId: gap?.assetId || prev.linkedAssetId,
        owner: gap?.owner || prev.owner,
      }));
    }
  }, [psiGaps]);

  const selectedSite = sites.find(site => site.id === form.linkedSiteId);
  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm(prev => ({ ...prev, [key]: value }));
  const toggleEvidence = (type: EvidenceType) => update('requiredEvidence', form.requiredEvidence.includes(type)
    ? form.requiredEvidence.filter(item => item !== type)
    : [...form.requiredEvidence, type]);

  function handleSubmit() {
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = 'Action title is required';
    if (!form.linkedSiteId) nextErrors.site = 'Site is required';
    if (!form.owner) nextErrors.owner = 'Owner is required';
    if (!form.dueDate) nextErrors.dueDate = 'Due date is required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const id = `CA-2026-${String(Date.now()).slice(-4)}`;
    addCorrectiveAction({
      id, title: form.title.trim(), description: form.description.trim() || form.title.trim(),
      linkedPSIGapId: form.linkedPSIGapId || undefined, linkedAuditFindingId: form.linkedAuditFindingId || undefined,
      linkedSiteId: form.linkedSiteId, linkedAssetId: form.linkedAssetId, owner: form.owner,
      assignedBy: currentUser.name, assignedDate: new Date().toISOString().slice(0, 10), dueDate: form.dueDate,
      priority: form.priority, requiredEvidence: form.requiredEvidence, status: 'Assigned', percentComplete: 0,
      nextStep: form.nextStep.trim() || 'Owner to review requirements and begin remediation', evidenceIds: [],
      reviewStatus: 'Not Submitted', lastUpdated: new Date().toISOString(), activityHistory: [],
    });
    const noteId = new URLSearchParams(window.location.search).get('note');
    if (noteId) useAppStore.getState().linkFieldNoteToAction(noteId, id);
    setSubmitted(true);
    setTimeout(() => router.push(`/corrective-actions?action=${encodeURIComponent(id)}`), 900);
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Corrective Actions', href: '/corrective-actions' }, { label: 'New Action' }]}>
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <div className="flex items-start gap-3 mb-6">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}><ArrowLeft className="h-4 w-4" /></Button>
          <div><h1 className="text-xl font-bold">Create Corrective Action</h1><p className="text-sm text-muted-foreground">Assign and link a remediation task with clear evidence requirements.</p></div>
        </div>
        <div className="bg-card border border-border rounded-lg p-5 space-y-5">
          <div><Label>Action title</Label><Input value={form.title} onChange={e => update('title', e.target.value)} className={cn('mt-1', errors.title && 'border-red-500')} />{errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}</div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e => update('description', e.target.value)} className="mt-1 min-h-24" /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Label>Linked PSI gap</Label><select value={form.linkedPSIGapId} onChange={e => { const gap=psiGaps.find(g=>g.id===e.target.value); setForm(prev=>({...prev,linkedPSIGapId:e.target.value,linkedSiteId:gap?.siteId||prev.linkedSiteId,linkedAssetId:gap?.assetId||prev.linkedAssetId})); }} className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="">None</option>{psiGaps.filter(g=>currentUser.assignedSites.includes(g.siteId)).map(g=><option key={g.id} value={g.id}>{g.id} - {g.title}</option>)}</select></div>
            <div><Label>Linked audit finding</Label><select value={form.linkedAuditFindingId} onChange={e => update('linkedAuditFindingId', e.target.value)} className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="">None</option>{auditFindings.map(f=><option key={f.id} value={f.id}>{f.id} - {f.title}</option>)}</select></div>
            <div><Label>Site</Label><select value={form.linkedSiteId} onChange={e => update('linkedSiteId', e.target.value)} className={cn('mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm',errors.site&&'border-red-500')}><option value="">Select site</option>{sites.filter(s=>currentUser.assignedSites.includes(s.id)).map(s=><option key={s.id} value={s.id}>{s.siteCode} - {s.name}</option>)}</select></div>
            <div><Label>Asset / equipment</Label><select value={form.linkedAssetId} onChange={e => update('linkedAssetId', e.target.value)} className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm"><option value="">Select asset</option>{selectedSite?.assets.map(a=><option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</select></div>
            <div><Label>Owner</Label><select value={form.owner} onChange={e => update('owner', e.target.value)} className={cn('mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm',errors.owner&&'border-red-500')}><option value="">Assign owner</option>{users.filter(u=>u.role==='Operations Manager').map(u=><option key={u.id} value={u.name}>{u.name} - {u.role}</option>)}</select></div>
            <div><Label>Due date</Label><Input type="date" value={form.dueDate} onChange={e => update('dueDate', e.target.value)} className={cn('mt-1',errors.dueDate&&'border-red-500')} /></div>
            <div><Label>Priority</Label><select value={form.priority} onChange={e => update('priority', e.target.value as Priority)} className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm">{(['Critical','High','Medium','Low'] as Priority[]).map(p=><option key={p}>{p}</option>)}</select></div>
            <div><Label>Next step</Label><Input value={form.nextStep} onChange={e => update('nextStep', e.target.value)} className="mt-1" /></div>
          </div>
          <div><Label>Required evidence</Label><div className="flex flex-wrap gap-2 mt-2">{EVIDENCE_TYPES.map(type=><button type="button" key={type} onClick={()=>toggleEvidence(type)} className={cn('px-2.5 py-1 rounded-md border text-xs',form.requiredEvidence.includes(type)?'bg-primary text-primary-foreground border-primary':'bg-background hover:bg-muted')}>{form.requiredEvidence.includes(type)?<CheckCircle2 className="inline h-3 w-3 mr-1"/>:<Plus className="inline h-3 w-3 mr-1"/>}{type}</button>)}</div></div>
          <div><Label>Attachment placeholder</Label>{form.attachment?<div className="mt-2 flex items-center gap-2 rounded-md border p-2 text-sm"><Paperclip className="h-4 w-4"/><span className="flex-1">{form.attachment}</span><button onClick={()=>update('attachment','')}><X className="h-4 w-4"/></button></div>:<Button type="button" variant="outline" size="sm" className="mt-2" onClick={()=>update('attachment','Action_scope_note.pdf')}><Paperclip className="h-4 w-4 mr-1"/>Attach mock file</Button>}</div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={()=>router.back()}>Cancel</Button><Button onClick={handleSubmit} disabled={submitted}>{submitted?'Action created':'Create Action'}</Button></div>
        </div>
      </div>
    </AppShell>
  );
}
