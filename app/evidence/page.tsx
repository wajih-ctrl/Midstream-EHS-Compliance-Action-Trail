'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { EvidenceStatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  FolderOpen, Search, Upload, FileText, Image as ImageIcon,
  FileCheck, Eye, Download, CheckCircle2, XCircle, RefreshCw,
  ArrowRight, Filter, Plus, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { Evidence, EvidenceType, EvidenceStatus } from '@/lib/types';
import { hasCapability } from '@/lib/permissions';

const EVIDENCE_TYPES: EvidenceType[] = ['Photo', 'Document', 'Inspection Note', 'Engineer Sign-Off', 'Updated Drawing', 'Datasheet', 'Field Verification'];
const REVIEW_STATUSES: EvidenceStatus[] = ['Missing', 'Draft', 'Uploaded', 'Pending Review', 'Approved', 'Rejected', 'Replacement Requested'];

function FileIcon({ type }: { type: string }) {
  if (type.toLowerCase().includes('photo') || type.toLowerCase().includes('.jpg') || type.toLowerCase().includes('.png')) {
    return <ImageIcon className="h-5 w-5 text-blue-500" />;
  }
  if (type.toLowerCase().includes('pdf') || type.toLowerCase().includes('document')) {
    return <FileText className="h-5 w-5 text-red-500" />;
  }
  if (type.toLowerCase().includes('sign')) {
    return <FileCheck className="h-5 w-5 text-emerald-500" />;
  }
  return <FileText className="h-5 w-5 text-muted-foreground" />;
}

export default function EvidencePage() {
  const router = useRouter();
  const { evidence, psiGaps, correctiveActions, currentUser, currentRole, updateEvidenceStatus, recommendEvidence } = useAppStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<EvidenceType | ''>('');
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | ''>('');
  const [gapFilter, setGapFilter] = useState('');
  const [selected, setSelected] = useState<Evidence | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewDecision, setReviewDecision] = useState<'approve' | 'reject' | null>(null);
  const canRecommendEvidence = hasCapability(currentRole, 'recommendEvidence');
  const canMakeFinalDecision = hasCapability(currentRole, 'finalEvidenceDecision');
  const canUploadEvidence = hasCapability(currentRole, 'uploadEvidence');
  const assignedActionIds = useMemo(() => correctiveActions
    .filter(action => action.owner === currentUser.name)
    .map(action => action.id), [correctiveActions, currentUser.name]);
  const visibleEvidence = useMemo(() => currentRole === 'Operations Manager'
    ? evidence.filter(item => item.uploadedBy === currentUser.name || (item.linkedCorrectiveActionId && assignedActionIds.includes(item.linkedCorrectiveActionId)))
    : evidence, [assignedActionIds, currentRole, currentUser.name, evidence]);
  const canActOnSelectedEvidence = Boolean(selected) && (
    (canRecommendEvidence && selected?.reviewStatus === 'Pending Review' && !selected.reviewRecommendation)
    || (canMakeFinalDecision && selected?.reviewStatus === 'Pending Review' && Boolean(selected.reviewRecommendation))
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('item');
    const status = params.get('status');
    const type = params.get('type');
    const gap = params.get('gap');
    const item = visibleEvidence.find(ev => ev.id === id);

    if (status && REVIEW_STATUSES.includes(status as EvidenceStatus)) {
      setStatusFilter(status as EvidenceStatus);
    }
    if (type && EVIDENCE_TYPES.includes(type as EvidenceType)) {
      setTypeFilter(type as EvidenceType);
    }
    if (gap) {
      setGapFilter(gap);
    }
    if (item) {
      setSelected(item);
      setReviewOpen(true);
    }
  }, [visibleEvidence]);

  const filtered = useMemo(() => visibleEvidence.filter(e => {
    const matchSearch = !search || [e.title, e.mockFileName, e.uploadedBy, e.evidenceType]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchType = !typeFilter || e.evidenceType === typeFilter;
    const matchStatus = !statusFilter || e.reviewStatus === statusFilter;
    const matchGap = !gapFilter || e.linkedPSIGapId === gapFilter;
    return matchSearch && matchType && matchStatus && matchGap;
  }), [visibleEvidence, search, typeFilter, statusFilter, gapFilter]);

  const stats = useMemo(() => ({
    total: visibleEvidence.length,
    pending: visibleEvidence.filter(e => e.reviewStatus === 'Pending Review').length,
    approved: visibleEvidence.filter(e => e.reviewStatus === 'Approved').length,
    rejected: visibleEvidence.filter(e => e.reviewStatus === 'Rejected').length,
  }), [visibleEvidence]);

  function handleReview() {
    if (!selected || !reviewDecision || !canActOnSelectedEvidence) return;
    if (canRecommendEvidence) {
      recommendEvidence(
        selected.id,
        reviewDecision === 'approve' ? 'Approve' : 'Reject',
        reviewComment,
        currentUser.name,
      );
      toast.success('Recommendation submitted to Compliance Manager');
      setReviewOpen(false);
      setReviewComment('');
      setReviewDecision(null);
      setSelected(null);
      return;
    }

    if (!canMakeFinalDecision) return;
    updateEvidenceStatus(
      selected.id,
      reviewDecision === 'approve' ? 'Approved' : 'Rejected',
      reviewComment,
      currentUser.name,
    );
    toast.success(`Evidence ${reviewDecision === 'approve' ? 'approved' : 'rejected'} successfully`);
    setReviewOpen(false);
    setReviewComment('');
    setReviewDecision(null);
    setSelected(null);
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Evidence' }]}>
      <div className="p-6 max-w-[1300px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Evidence Library</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              All uploaded evidence linked to PSI gaps and corrective actions - review status, recommendations, final decisions, and file details.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('evidence-library', filtered.map(e => ({ ID: e.id, File: e.mockFileName, Type: e.evidenceType, UploadedBy: e.uploadedBy, Uploaded: e.uploadDate, Status: e.reviewStatus })))}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            {canUploadEvidence && <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push('/evidence/upload')}>
              <Upload className="h-3.5 w-3.5" /> Upload Evidence
            </Button>}
          </div>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: `${stats.total} Total`, cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', action: () => setStatusFilter('') },
            { label: `${stats.pending} Pending Review`, cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400', action: () => setStatusFilter('Pending Review') },
            { label: `${stats.approved} Approved`, cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400', action: () => setStatusFilter('Approved') },
            { label: `${stats.rejected} Rejected`, cls: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400', action: () => setStatusFilter('Rejected') },
          ].map(s => (
            <button key={s.label} onClick={s.action}
              className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-transparent hover:border-current/20 transition-colors', s.cls)}>
              {s.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search evidence…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          {[
            { value: typeFilter, onChange: (v: string) => setTypeFilter(v as EvidenceType | ''), placeholder: 'All Types', options: EVIDENCE_TYPES.map(t => ({ value: t, label: t })) },
            { value: statusFilter, onChange: (v: string) => setStatusFilter(v as EvidenceStatus | ''), placeholder: 'All Statuses', options: REVIEW_STATUSES.map(s => ({ value: s, label: s })) },
            { value: gapFilter, onChange: (v: string) => setGapFilter(v), placeholder: 'All Gaps', options: psiGaps.filter(g => g.uploadedEvidenceIds.length > 0).map(g => ({ value: g.id, label: g.id })) },
          ].map((f, i) => (
            <select key={i} value={f.value} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => f.onChange(e.target.value)}
              className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">{f.placeholder}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} evidence file{filtered.length !== 1 ? 's' : ''}</p>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {['File', 'Type', 'Linked Gap', 'Linked Action', 'Uploaded By', 'Date', 'Reviewer', 'Status', ''].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(ev => {
                  const gap = psiGaps.find(g => g.id === ev.linkedPSIGapId);
                  const action = correctiveActions.find(a => a.id === ev.linkedCorrectiveActionId);
                  return (
                    <tr key={ev.id} className="border-b border-border hover:bg-muted/30 transition-colors group cursor-pointer"
                      onClick={() => { setSelected(ev); setReviewOpen(true); }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <FileIcon type={ev.evidenceType + ev.mockFileName} />
                          <div>
                            <p className="font-medium text-foreground">{ev.mockFileName}</p>
                            <p className="text-[10px] text-muted-foreground">{ev.mockFileSize}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{ev.evidenceType}</td>
                      <td className="px-4 py-3">
                        {gap ? (
                          <Link href={`/psi-gaps/${gap.id}`} onClick={e => e.stopPropagation()}
                            className="font-mono text-primary hover:underline">{gap.id}</Link>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        {action ? (
                          <span className="font-mono text-muted-foreground">{action.id}</span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <UserAvatar name={ev.uploadedBy} size="xs" />
                          <span className="text-muted-foreground">{ev.uploadedBy.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {format(new Date(ev.uploadDate), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {ev.reviewRecommendation ? (
                          <span className="text-indigo-700">{ev.reviewRecommendation} recommended</span>
                        ) : ev.reviewer || <span className="text-muted-foreground/50">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3"><EvidenceStatusBadge status={ev.reviewStatus} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                          {(ev.reviewStatus === 'Uploaded' || ev.reviewStatus === 'Pending Review') && (
                            <Button variant="ghost" size="icon" className="h-6 w-6"
                              onClick={e => { e.stopPropagation(); setSelected(ev); setReviewOpen(true); }}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-14">
              <FolderOpen className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-sm mb-1">No evidence found</p>
              <p className="text-xs text-muted-foreground mb-4">Upload evidence files and link them to PSI gaps or corrective actions.</p>
              {canUploadEvidence && <Button size="sm" onClick={() => router.push('/evidence/upload')} className="gap-1.5">
                <Upload className="h-3.5 w-3.5" /> Upload Evidence
              </Button>}
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">{canActOnSelectedEvidence ? 'Review Evidence' : 'Evidence Details'}</DialogTitle>
            <DialogDescription className="text-xs">
              {selected?.mockFileName} · {selected?.evidenceType}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              {/* Mock preview */}
              <div className="h-40 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <FileIcon type={selected.evidenceType} />
                  <p className="text-xs mt-2 font-medium">{selected.mockFileName}</p>
                  <p className="text-[10px] mt-0.5">{selected.mockFileSize} · Version {selected.version}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Evidence Type</p>
                  <p className="font-medium mt-0.5">{selected.evidenceType}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Uploaded By</p>
                  <p className="font-medium mt-0.5">{selected.uploadedBy}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Upload Date</p>
                  <p className="font-medium mt-0.5">{format(new Date(selected.uploadDate), 'MMM d, yyyy')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Linked Gap</p>
                  {selected.linkedPSIGapId ? (
                    <Link href={`/psi-gaps/${selected.linkedPSIGapId}`} className="font-mono text-primary hover:underline font-medium">
                      {selected.linkedPSIGapId}
                    </Link>
                  ) : <p className="font-medium mt-0.5">—</p>}
                </div>
              </div>

              {selected.reviewRecommendation && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                  <p className="font-semibold">Auditor recommendation: {selected.reviewRecommendation}</p>
                  <p className="mt-1 text-indigo-800">
                    {selected.recommendedBy || selected.reviewer}
                    {selected.recommendationDate ? ` on ${format(new Date(selected.recommendationDate), 'MMM d, yyyy')}` : ''}
                  </p>
                  {selected.reviewerComment && <p className="mt-2 leading-relaxed">{selected.reviewerComment}</p>}
                </div>
              )}

              {canActOnSelectedEvidence ? (
                <>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">
                      {canRecommendEvidence ? 'Reviewer Recommendation Comment' : 'Final Decision Comment'}
                    </label>
                    <Textarea
                      placeholder={canRecommendEvidence ? 'Add the reason for your recommendation...' : 'Add a final decision comment (optional)...'}
                      value={reviewComment}
                      onChange={e => setReviewComment(e.target.value)}
                      className="mt-1 min-h-[70px] text-sm resize-none"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => setReviewDecision('approve')}
                      className={cn('flex-1 flex items-center justify-center gap-1.5 h-9 rounded-md border text-xs font-medium transition-all',
                        reviewDecision === 'approve'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50')}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {canRecommendEvidence ? 'Recommend Approval' : 'Approve Evidence'}
                    </button>
                    <button onClick={() => setReviewDecision('reject')}
                      className={cn('flex-1 flex items-center justify-center gap-1.5 h-9 rounded-md border text-xs font-medium transition-all',
                        reviewDecision === 'reject'
                          ? 'bg-red-600 text-white border-red-600'
                          : 'border-red-200 text-red-700 hover:bg-red-50')}>
                      <XCircle className="h-3.5 w-3.5" /> {canRecommendEvidence ? 'Recommend Rejection' : 'Reject Evidence'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                  Evidence decisions are handled by Auditor / Reviewer recommendations and Compliance Manager final approval.
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => { setReviewOpen(false); setReviewDecision(null); }}>Cancel</Button>
            {canActOnSelectedEvidence && (
              <Button size="sm" disabled={!reviewDecision || (canRecommendEvidence && !reviewComment.trim())} onClick={handleReview}
                className={cn(reviewDecision === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : reviewDecision === 'reject' ? 'bg-red-600 hover:bg-red-700' : '')}>
                {canRecommendEvidence
                  ? 'Submit Recommendation'
                  : reviewDecision === 'approve'
                    ? 'Record Final Approval'
                    : reviewDecision === 'reject'
                      ? 'Record Final Rejection'
                      : 'Submit Final Decision'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
