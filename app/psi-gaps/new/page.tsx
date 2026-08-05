'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ShieldAlert, Plus, X, Save, AlertTriangle,
  Info, ChevronLeft, Check, Paperclip,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RiskLevel } from '@/lib/types';

const RISK_LEVELS: { value: RiskLevel; label: string; desc: string; cls: string }[] = [
  { value: 'critical', label: 'Critical', desc: 'Immediate life-safety or regulatory consequence', cls: 'border-red-400 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400' },
  { value: 'high', label: 'High', desc: 'Significant compliance or safety risk', cls: 'border-orange-400 bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-400' },
  { value: 'medium', label: 'Medium', desc: 'Moderate risk, scheduled remediation', cls: 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400' },
  { value: 'low', label: 'Low', desc: 'Administrative or documentation gap', cls: 'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' },
];

const CATEGORIES = [
  'Process Safety Information', 'Mechanical Integrity', 'Operating Procedures',
  'Management of Change', 'Emergency Response', 'Training/Competency',
  'Equipment Documentation', 'Audit/Inspection', 'Field Verification', 'Regulatory Compliance',
];

const SOURCES = ['Audit Finding', 'Inspection', 'Field Note', 'Internal Review', 'Regulatory Review', 'Near Miss Report', 'Incident Investigation'];
const EVIDENCE_TYPES = ['Document', 'Photo', 'Engineer Sign-Off', 'Field Verification', 'Inspection Note', 'Updated Drawing', 'Datasheet'];

export default function NewPSIGapPage() {
  const router = useRouter();
  const { sites, auditFindings, users, addPSIGap, currentUser } = useAppStore();

  const [form, setForm] = useState({
    title: '',
    siteId: '',
    assetId: '',
    equipmentSystem: '',
    requirementCategory: '',
    description: '',
    riskLevel: '' as RiskLevel | '',
    source: '',
    owner: currentUser?.name || '',
    dueDate: '',
    dateIdentified: new Date().toISOString().slice(0, 10),
    missingInformation: [] as string[],
    requiredEvidenceTypes: [] as string[],
    linkedFieldNoteIds: [] as string[],
    linkedAuditFindingIds: [] as string[],
    escalationReason: '',
    requiredCorrectiveAction: '',
    attachment: '',
  });

  const [missingInfoInput, setMissingInfoInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const selectedSite = sites.find(s => s.id === form.siteId);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const noteId = params.get('note');
    const auditId = params.get('audit');
    const title = params.get('title');
    const siteId = params.get('site');
    if (noteId || auditId || title || siteId) setForm(prev => ({
      ...prev, title: title || prev.title, description: title || prev.description,
      siteId: siteId || prev.siteId, source: noteId ? 'Field Note' : auditId ? 'Audit Finding' : prev.source,
      linkedFieldNoteIds: noteId ? [noteId] : prev.linkedFieldNoteIds,
      linkedAuditFindingIds: auditId ? [auditId] : prev.linkedAuditFindingIds,
      missingInformation: title ? [title] : prev.missingInformation,
    }));
  }, []);

  function update(field: string, value: unknown) {
    setForm(f => ({ ...f, [field]: value }));
    setErrors(e => { const n = { ...e }; delete n[field]; return n; });
  }

  function addMissingItem() {
    if (missingInfoInput.trim()) {
      update('missingInformation', [...form.missingInformation, missingInfoInput.trim()]);
      setMissingInfoInput('');
    }
  }

  function removeMissingItem(idx: number) {
    update('missingInformation', form.missingInformation.filter((_, i) => i !== idx));
  }

  function toggleEvidence(type: string) {
    update('requiredEvidenceTypes',
      form.requiredEvidenceTypes.includes(type)
        ? form.requiredEvidenceTypes.filter(t => t !== type)
        : [...form.requiredEvidenceTypes, type]
    );
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.siteId) e.siteId = 'Site is required';
    if (!form.requirementCategory) e.requirementCategory = 'Category is required';
    if (!form.description.trim()) e.description = 'Description is required';
    if (!form.riskLevel) e.riskLevel = 'Risk level is required';
    if (!form.source) e.source = 'Source is required';
    if (!form.owner) e.owner = 'Owner is required';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    if (form.missingInformation.length === 0) e.missingInformation = 'Add at least one missing information item';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    const now = new Date().toISOString();
    const id = `PSI-${Date.now()}`;
    addPSIGap({
      id, title: form.title, siteId: form.siteId, assetId: form.assetId,
      equipmentSystem: form.equipmentSystem, description: form.description,
      missingInformation: form.missingInformation,
      owner: form.owner, dueDate: form.dueDate,
      riskLevel: form.riskLevel as RiskLevel,
      source: form.source as import('@/lib/types').GapSource,
      requirementCategory: form.requirementCategory as import('@/lib/types').RequirementCategory,
      requiredEvidenceTypes: form.requiredEvidenceTypes as import('@/lib/types').EvidenceType[],
      status: 'Open',
      reviewStatus: 'Not Submitted',
      closeoutStatus: 'Open',
      uploadedEvidenceIds: [],
      linkedFieldNoteIds: form.linkedFieldNoteIds, linkedAuditFindingIds: form.linkedAuditFindingIds,
      linkedCorrectiveActionIds: [],
      comments: [],
      activityHistory: [],
      createdBy: currentUser?.name || '',
      createdDate: now,
      dateIdentified: form.dateIdentified,
      lastUpdated: now,
    });
    setSubmitted(true);
    setTimeout(() => form.requiredCorrectiveAction.trim()
      ? router.push(`/corrective-actions/new?gap=${id}&title=${encodeURIComponent(form.requiredCorrectiveAction)}`)
      : router.push(`/psi-gaps/${id}`), 1000);
  }

  if (submitted) {
    return (
      <AppShell breadcrumbs={[{ label: 'PSI Gaps', href: '/psi-gaps' }, { label: 'New Gap' }]}>
        <div className="flex flex-col items-center justify-center h-80 gap-3">
          <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
            <Check className="h-6 w-6 text-emerald-600" />
          </div>
          <p className="font-semibold text-lg">PSI Gap Logged</p>
          <p className="text-sm text-muted-foreground">Redirecting to PSI Gaps list…</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumbs={[{ label: 'PSI Gaps', href: '/psi-gaps' }, { label: 'New PSI Gap' }]}>
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" />
              Log New PSI Gap
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">Record a process safety information deficiency for tracking and remediation.</p>
          </div>
        </div>

        {/* Section 1 – Identification */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Identification</CardTitle>
            <CardDescription className="text-xs">Core details that identify the gap and its location.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-xs">Gap Title <span className="text-red-500">*</span></Label>
              <Input id="title" placeholder="e.g. Missing relief valve datasheet for RV-204" value={form.title} onChange={e => update('title', e.target.value)} className={cn('h-9 text-sm', errors.title && 'border-red-400')} />
              {errors.title && <p className="text-[11px] text-red-500">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="site" className="text-xs">Site <span className="text-red-500">*</span></Label>
                <select id="site" value={form.siteId} onChange={e => { update('siteId', e.target.value); update('assetId', ''); }}
                  className={cn('w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', errors.siteId && 'border-red-400')}>
                  <option value="">Select site…</option>
                  {sites.filter(s => currentUser.assignedSites.includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.name} ({s.siteCode})</option>)}
                </select>
                {errors.siteId && <p className="text-[11px] text-red-500">{errors.siteId}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="asset" className="text-xs">Asset / Equipment</Label>
                <select id="asset" value={form.assetId} onChange={e => update('assetId', e.target.value)}
                  disabled={!selectedSite}
                  className="w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50">
                  <option value="">Select asset…</option>
                  {selectedSite?.assets.map(a => <option key={a.id} value={a.id}>{a.name} ({a.code})</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label className="text-xs">Date Identified</Label><Input type="date" value={form.dateIdentified} onChange={e => update('dateIdentified', e.target.value)} className="h-9 text-sm" /></div>
              <div className="space-y-1.5"><Label className="text-xs">Linked Audit Finding</Label><select value={form.linkedAuditFindingIds[0] || ''} onChange={e => update('linkedAuditFindingIds', e.target.value ? [e.target.value] : [])} className="w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background"><option value="">None</option>{auditFindings.map(f => <option key={f.id} value={f.id}>{f.id} - {f.title}</option>)}</select></div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="system" className="text-xs">Equipment System / Description</Label>
              <Input id="system" placeholder="e.g. Compressor Unit 2 — relief system" value={form.equipmentSystem} onChange={e => update('equipmentSystem', e.target.value)} className="h-9 text-sm" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs">Requirement Category <span className="text-red-500">*</span></Label>
                <select id="category" value={form.requirementCategory} onChange={e => update('requirementCategory', e.target.value)}
                  className={cn('w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', errors.requirementCategory && 'border-red-400')}>
                  <option value="">Select category…</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.requirementCategory && <p className="text-[11px] text-red-500">{errors.requirementCategory}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="source" className="text-xs">Identified From <span className="text-red-500">*</span></Label>
                <select id="source" value={form.source} onChange={e => update('source', e.target.value)}
                  className={cn('w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', errors.source && 'border-red-400')}>
                  <option value="">Select source…</option>
                  {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.source && <p className="text-[11px] text-red-500">{errors.source}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2 – Description */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Gap Description</CardTitle>
            <CardDescription className="text-xs">Provide a detailed description of what is missing or deficient.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs">Full Description <span className="text-red-500">*</span></Label>
              <Textarea id="description" placeholder="Describe the PSI deficiency in detail — what regulation or standard applies, what specific documentation or information is missing, and any context about how the gap was identified..." value={form.description} onChange={e => update('description', e.target.value)} className={cn('min-h-[100px] text-sm', errors.description && 'border-red-400')} />
              {errors.description && <p className="text-[11px] text-red-500">{errors.description}</p>}
            </div>

            {/* Missing info list */}
            <div className="space-y-1.5">
              <Label className="text-xs">Missing Information Items <span className="text-red-500">*</span></Label>
              <p className="text-[11px] text-muted-foreground">Enumerate each specific piece of information or documentation that is missing.</p>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Verified sizing calculation" value={missingInfoInput}
                  onChange={e => setMissingInfoInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addMissingItem(); } }}
                  className="h-8 text-sm flex-1"
                />
                <Button type="button" size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={addMissingItem}>
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
              {errors.missingInformation && <p className="text-[11px] text-red-500">{errors.missingInformation}</p>}
              {form.missingInformation.length > 0 && (
                <ul className="space-y-1 mt-2">
                  {form.missingInformation.map((item, i) => (
                    <li key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted text-xs">
                      <span className="text-muted-foreground shrink-0">{i + 1}.</span>
                      <span className="flex-1">{item}</span>
                      <button onClick={() => removeMissingItem(i)} className="text-muted-foreground hover:text-red-500 transition-colors">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section 3 – Risk and Assignment */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Risk Level & Assignment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Risk level picker */}
            <div className="space-y-1.5">
              <Label className="text-xs">Risk Level <span className="text-red-500">*</span></Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RISK_LEVELS.map(r => (
                  <button key={r.value} type="button" onClick={() => update('riskLevel', r.value)}
                    className={cn(
                      'p-3 rounded-xl border-2 text-left transition-all duration-150',
                      form.riskLevel === r.value ? r.cls + ' border-current' : 'border-border bg-background hover:bg-muted/50',
                    )}>
                    <p className="text-xs font-bold mb-0.5">{r.label}</p>
                    <p className={cn('text-[10px] leading-snug', form.riskLevel === r.value ? 'opacity-80' : 'text-muted-foreground')}>{r.desc}</p>
                  </button>
                ))}
              </div>
              {errors.riskLevel && <p className="text-[11px] text-red-500">{errors.riskLevel}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="owner" className="text-xs">Owner <span className="text-red-500">*</span></Label>
                <select id="owner" value={form.owner} onChange={e => update('owner', e.target.value)}
                  className={cn('w-full h-9 text-sm px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', errors.owner && 'border-red-400')}>
                  <option value="">Select owner…</option>
                  {users.map(user => <option key={user.id} value={user.name}>{user.name} - {user.role}</option>)}
                </select>
                {errors.owner && <p className="text-[11px] text-red-500">{errors.owner}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dueDate" className="text-xs">Target Resolution Date <span className="text-red-500">*</span></Label>
                <Input id="dueDate" type="date" value={form.dueDate} onChange={e => update('dueDate', e.target.value)} className={cn('h-9 text-sm', errors.dueDate && 'border-red-400')} />
                {errors.dueDate && <p className="text-[11px] text-red-500">{errors.dueDate}</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 4 – Required Evidence */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Required Evidence</CardTitle>
            <CardDescription className="text-xs">Select the types of evidence needed to close this gap.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {EVIDENCE_TYPES.map(type => (
                <button key={type} type="button" onClick={() => toggleEvidence(type)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-all duration-150',
                    form.requiredEvidenceTypes.includes(type)
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
                  )}>
                  {form.requiredEvidenceTypes.includes(type) && <Check className="h-3 w-3 inline mr-1" />}
                  {type}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              <div className="space-y-1.5"><Label className="text-xs">Required Corrective Action</Label><Input placeholder="e.g. Upload verified sizing package" value={form.requiredCorrectiveAction} onChange={e => update('requiredCorrectiveAction', e.target.value)} className="h-9 text-sm" /><p className="text-[11px] text-muted-foreground">When entered, the next screen creates and links the action.</p></div>
              <div className="space-y-1.5"><Label className="text-xs">Attachment Placeholder</Label><Button type="button" variant="outline" className="w-full h-9 justify-start" onClick={() => update('attachment', form.attachment ? '' : 'Field_observation_attachment.pdf')}><Paperclip className="h-3.5 w-3.5 mr-2" />{form.attachment || 'Attach mock file'}</Button></div>
            </div>
          </CardContent>
        </Card>

        {/* Risk warning */}
        {(form.riskLevel === 'critical' || form.riskLevel === 'high') && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 dark:bg-red-950 dark:border-red-800 flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-red-700 dark:text-red-400">High-priority gap</p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                This gap will be flagged for immediate review by the Compliance Manager. Corrective actions should be initiated within 48 hours.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => router.back()}>Cancel</Button>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleSubmit}>
            <Save className="h-3.5 w-3.5" /> Save PSI Gap
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
