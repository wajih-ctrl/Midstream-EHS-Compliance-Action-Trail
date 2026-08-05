'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Upload, FileText, Image as ImageIcon, CheckCircle2, ChevronLeft,
  X, Link2, AlertCircle, Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EvidenceType } from '@/lib/types';
import { toast } from 'sonner';

const EVIDENCE_TYPES: { value: EvidenceType; label: string; desc: string; icon: React.ReactNode }[] = [
  { value: 'Photo', label: 'Photo', desc: 'Field photographs of the equipment or condition', icon: <ImageIcon className="h-4 w-4" /> },
  { value: 'Document', label: 'Document', desc: 'PDF reports, compliance documents, certificates', icon: <FileText className="h-4 w-4" /> },
  { value: 'Inspection Note', label: 'Inspection Note', desc: 'Formal inspection summary or checklist result', icon: <FileText className="h-4 w-4" /> },
  { value: 'Engineer Sign-Off', label: 'Engineer Sign-Off', desc: 'Signed engineering verification or approval', icon: <CheckCircle2 className="h-4 w-4" /> },
  { value: 'Updated Drawing', label: 'Updated Drawing', desc: 'P&ID or engineering drawing revision', icon: <FileText className="h-4 w-4" /> },
  { value: 'Datasheet', label: 'Datasheet', desc: 'Equipment datasheet or technical specification', icon: <FileText className="h-4 w-4" /> },
  { value: 'Field Verification', label: 'Field Verification', desc: 'Physical field verification record', icon: <CheckCircle2 className="h-4 w-4" /> },
];

const MOCK_FILES = [
  { name: 'PSI_photo_001.jpg', size: '1.4 MB', type: 'image/jpeg' },
  { name: 'Engineering_SignOff_Rev2.pdf', size: '0.8 MB', type: 'application/pdf' },
  { name: 'Inspection_Report_Q2.pdf', size: '2.1 MB', type: 'application/pdf' },
  { name: 'Updated_PID_Rev5.pdf', size: '3.7 MB', type: 'application/pdf' },
  { name: 'Equipment_Datasheet.pdf', size: '0.5 MB', type: 'application/pdf' },
];

function EvidenceUploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { psiGaps, correctiveActions, currentUser, addEvidence } = useAppStore();

  const assignedActions = correctiveActions.filter(action => action.owner === currentUser.name && action.status !== 'Complete');
  const requestedActionId = searchParams.get('action') || '';
  const initialAction = assignedActions.find(action => action.id === requestedActionId);
  const initialActionId = initialAction?.id || '';
  const initialGapId = initialAction?.linkedPSIGapId || '';

  const [evidenceType, setEvidenceType] = useState<EvidenceType>('Document');
  const [linkedGapId, setLinkedGapId] = useState(initialGapId);
  const [linkedActionId, setLinkedActionId] = useState(initialActionId);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [reviewerComment, setReviewerComment] = useState('');
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const errs: Record<string, string> = {};
    if (!selectedFile) errs.file = 'Please select a file to upload';
    if (!linkedActionId || !assignedActions.some(action => action.id === linkedActionId)) errs.link = 'Select one of your assigned corrective actions';
    return errs;
  }

  function handleSubmit() {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    const fileExt = selectedFile!.name.split('.').pop()?.toUpperCase() || 'FILE';
    addEvidence({
      id: `EV-${Date.now()}`,
      title: title || selectedFile!.name,
      evidenceType,
      linkedPSIGapId: linkedGapId || undefined,
      linkedCorrectiveActionId: linkedActionId || undefined,
      mockFileName: selectedFile!.name,
      mockFileType: fileExt,
      mockFileSize: selectedFile!.size,
      fieldNote: notes || undefined,
      reviewerComment: reviewerComment || undefined,
      uploadedBy: currentUser.name,
      uploadDate: new Date().toISOString(),
      reviewStatus: 'Pending Review',
      version: 1,
    });

    setSubmitted(true);
    toast.success('Evidence uploaded successfully — pending review');
    setTimeout(() => {
      if (linkedGapId) router.push(`/psi-gaps/${linkedGapId}`);
      else router.push('/evidence');
    }, 1500);
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Evidence', href: '/evidence' }, { label: 'Upload' }]}>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">Upload Evidence</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Add supporting documents, photos, or sign-offs to a PSI gap or corrective action.</p>
          </div>
        </div>

        {submitted ? (
          <Card className="text-center p-10">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
            <h2 className="text-lg font-semibold mb-1">Evidence Uploaded</h2>
            <p className="text-sm text-muted-foreground">Your evidence has been submitted for review. Redirecting…</p>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Dropzone */}
            <div>
              <Label className="text-sm font-medium mb-2 block">File to Upload *</Label>
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files[0];
                  if (file) setSelectedFile({ name: file.name, size: `${(file.size / 1024 / 1024).toFixed(1)} MB` });
                  setErrors(prev => { const n = { ...prev }; delete n.file; return n; });
                }}
                className={cn(
                  'border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer',
                  dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30',
                  errors.file && 'border-red-400 bg-red-50 dark:bg-red-950/20',
                )}>
                {selectedFile ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div className="text-left">
                      <p className="font-medium text-sm">{selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground">{selectedFile.size}</p>
                    </div>
                    <button onClick={() => setSelectedFile(null)} className="ml-2 text-muted-foreground hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="h-8 w-8 text-muted-foreground mx-auto" />
                    <p className="text-sm font-medium text-muted-foreground">Drag & drop file here, or select a mock file below</p>
                    <p className="text-xs text-muted-foreground">PDF, PNG, JPG, DOCX supported (mock upload — no real file stored)</p>
                  </div>
                )}
              </div>
              {errors.file && <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.file}</p>}

              {/* Mock file picker */}
              <p className="text-xs text-muted-foreground mt-2 mb-1.5">Select a mock file:</p>
              <div className="flex flex-wrap gap-2">
                {MOCK_FILES.map(f => (
                  <button key={f.name} onClick={() => { setSelectedFile(f); setErrors(prev => { const n = {...prev}; delete n.file; return n; }); }}
                    className={cn('text-xs px-2.5 py-1 rounded-md border transition-all',
                      selectedFile?.name === f.name ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary/50')}>
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Evidence type */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Evidence Type *</Label>
              <div className="grid grid-cols-2 gap-2">
                {EVIDENCE_TYPES.map(t => (
                  <button key={t.value} onClick={() => setEvidenceType(t.value)}
                    className={cn('flex items-start gap-2.5 p-3 rounded-lg border text-left transition-all',
                      evidenceType === t.value ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:border-primary/40')}>
                    <span className={cn('shrink-0 mt-0.5', evidenceType === t.value ? 'text-primary' : 'text-muted-foreground')}>
                      {t.icon}
                    </span>
                    <div>
                      <p className="text-xs font-medium">{t.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Linking */}
            <div>
              <Label className="text-sm font-medium mb-2 flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5" /> Link to Record *
              </Label>
              {errors.link && <p className="text-xs text-red-600 mb-2 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.link}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">PSI Gap</Label>
                  <select value={linkedGapId} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setLinkedGapId(e.target.value); setErrors(prev => { const n = {...prev}; delete n.link; return n; }); }}
                    className="w-full h-9 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="">Select PSI Gap</option>
                    {psiGaps.filter(g => g.closeoutStatus === 'Open' && assignedActions.some(action => action.linkedPSIGapId === g.id)).map(g => (
                      <option key={g.id} value={g.id}>{g.id} — {g.title.slice(0, 40)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Corrective Action</Label>
                  <select value={linkedActionId} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { const action=assignedActions.find(item=>item.id===e.target.value); setLinkedActionId(e.target.value); setLinkedGapId(action?.linkedPSIGapId || ''); setErrors(prev => { const n = {...prev}; delete n.link; return n; }); }}
                    className="w-full h-9 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="">Select Action</option>
                    {assignedActions.map(a => (
                      <option key={a.id} value={a.id}>{a.id} — {a.title.slice(0, 40)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Optional fields */}
            <div className="space-y-3">
              <div>
                <Label className="text-sm font-medium mb-1 block">Title (Optional)</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. P&ID Rev 5 - HX-101 Heat Exchanger" className="text-sm h-9" />
              </div>
              <div>
                <Label className="text-sm font-medium mb-1 block">Notes (Optional)</Label>
                <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add context, version notes, or conditions of collection…"
                  className="min-h-[80px] text-sm resize-none" />
              </div>
              <div><Label className="text-sm font-medium mb-1 block">Reviewer Request / Comment (Optional)</Label><Input value={reviewerComment} onChange={e => setReviewerComment(e.target.value)} placeholder="Requested verification or reviewer context" className="text-sm h-9" /></div>
              <div className="grid grid-cols-2 gap-3 rounded-md border bg-muted/30 p-3 text-xs"><div><span className="text-muted-foreground">Uploaded by</span><p className="font-medium mt-0.5">{currentUser.name}</p></div><div><span className="text-muted-foreground">Upload date/time</span><p className="font-medium mt-0.5">{new Date().toLocaleString()}</p></div></div>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-start gap-2 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              Evidence uploaded here is marked as &ldquo;Pending Review&rdquo; and will be assigned to an Auditor / Reviewer. No real files are stored in this prototype.
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={() => router.back()}>Cancel</Button>
              <Button onClick={handleSubmit} className="gap-1.5">
                <Upload className="h-4 w-4" /> Submit Evidence
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function EvidenceUploadPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading evidence form...</div>}><EvidenceUploadContent /></Suspense>;
}
