'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, StatusBadge, EvidenceStatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  ShieldAlert, Upload, FileText, Link2, Wrench, AlertTriangle,
  CheckCircle2, XCircle, Calendar, User, MapPin, Building2,
  MessageSquare, ArrowRight, Eye, Download, FilePlus, Plus,
  ChevronLeft, RefreshCw, Clock, AlertOctagon,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { downloadText } from '@/lib/export';
import { hasCapability } from '@/lib/permissions';

const LIFECYCLE_STEPS = [
  { key: 'Open', label: 'Identified', icon: <ShieldAlert className="h-3.5 w-3.5" /> },
  { key: 'Assigned', label: 'Assigned', icon: <User className="h-3.5 w-3.5" /> },
  { key: 'In Progress', label: 'In Progress', icon: <RefreshCw className="h-3.5 w-3.5" /> },
  { key: 'Evidence Pending', label: 'Evidence', icon: <Upload className="h-3.5 w-3.5" /> },
  { key: 'Under Review', label: 'Under Review', icon: <Eye className="h-3.5 w-3.5" /> },
  { key: 'Closed', label: 'Closed', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
];

const STATUS_ORDER = ['Open', 'Assigned', 'In Progress', 'Evidence Pending', 'Under Review', 'Closed'];

function getStepIndex(status: string) {
  const idx = STATUS_ORDER.indexOf(status);
  return idx === -1 ? 0 : idx;
}

export default function PSIGapDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { psiGaps, sites, evidence, correctiveActions, auditFindings, fieldNotes, activityFeed, updatePSIGapStatus, closePSIGap, reopenPSIGap, addCommentToPSIGap, currentRole, currentUser } = useAppStore();

  const gapId = params.gapId as string;
  const gap = psiGaps.find(g => g.id === gapId);

  const [comment, setComment] = useState('');
  const [commentPosted, setCommentPosted] = useState(false);

  if (!gap) {
    return (
      <AppShell breadcrumbs={[{ label: 'PSI Gaps', href: '/psi-gaps' }, { label: 'Not Found' }]}>
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <ShieldAlert className="h-12 w-12 text-muted-foreground/30" />
          <p className="font-medium">PSI Gap not found</p>
          <Button variant="outline" size="sm" onClick={() => router.push('/psi-gaps')}>Back to PSI Gaps</Button>
        </div>
      </AppShell>
    );
  }

  const site = sites.find(s => s.id === gap.siteId);
  const asset = site?.assets.find(a => a.id === gap.assetId);
  const gapEvidence = evidence.filter(e => gap.uploadedEvidenceIds.includes(e.id));
  const gapActions = correctiveActions.filter(a => gap.linkedCorrectiveActionIds.includes(a.id));
  const gapAuditFindings = auditFindings.filter(f => gap.linkedAuditFindingIds.includes(f.id));
  const gapFieldNotes = fieldNotes.filter(n => gap.linkedFieldNoteIds.includes(n.id));
  const gapActivity = gap.activityHistory;

  const days = differenceInDays(new Date(gap.dueDate), new Date());
  const isOverdue = days < 0 && gap.closeoutStatus === 'Open';
  const stepIndex = getStepIndex(gap.status === 'Overdue' || gap.status === 'Escalated' ? 'Open' : gap.status);
  const evidenceProgress = gap.requiredEvidenceTypes.length > 0
    ? Math.round((gap.uploadedEvidenceIds.length / gap.requiredEvidenceTypes.length) * 100)
    : 100;
  const evidenceReady = gap.requiredEvidenceTypes.length > 0
    && gap.uploadedEvidenceIds.length >= gap.requiredEvidenceTypes.length
    && gapEvidence.length > 0
    && gapEvidence.every(item => item.reviewStatus === 'Approved');
  const canAssign = hasCapability(currentRole, 'assignWork');
  const canClose = hasCapability(currentRole, 'closePSIGap');
  const canReopen = hasCapability(currentRole, 'reopenPSIGap');
  const canUpload = hasCapability(currentRole, 'uploadEvidence') && gapActions.some(action => action.owner === currentUser.name);
  const canComment = ['EHS Manager', 'Auditor / Reviewer', 'Compliance Manager'].includes(currentRole);

  const canTransitionTo = (status: string): boolean => {
    if (gap.closeoutStatus === 'Closed') return false;
    if (status === 'Closed') return canClose && gap.status === 'Under Review' && evidenceReady;
    if (canAssign) return status === 'Assigned';
    return false;
  };

  function handleStatusChange(newStatus: string) {
    if (newStatus === 'Closed') {
      closePSIGap(gap!.id, `Closeout approved from lifecycle review with ${gap!.uploadedEvidenceIds.length} evidence file(s).`, currentUser.name, new Date().toISOString().slice(0, 10));
      toast.success('Gap closed and closeout trail updated');
      return;
    }
    updatePSIGapStatus(gap!.id, newStatus as any);
  }

  function postComment() {
    if (comment.trim()) {
      addCommentToPSIGap(gap!.id, comment.trim());
      setCommentPosted(true);
      setComment('');
      setTimeout(() => setCommentPosted(false), 2000);
    }
  }

  return (
    <AppShell breadcrumbs={[{ label: 'PSI Gaps', href: '/psi-gaps' }, { label: gap.id }]}>
      <div className="p-6 max-w-[1200px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 mt-0.5" onClick={() => router.back()}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-mono text-sm font-semibold text-muted-foreground">{gap.id}</span>
              <RiskBadge level={gap.riskLevel} />
              <StatusBadge status={gap.status} />
              {gap.closeoutStatus === 'Closed' && (
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Closed</span>
              )}
              {isOverdue && gap.closeoutStatus === 'Open' && (
                <span className="flex items-center gap-1 text-[11px] text-red-600 font-medium">
                  <AlertTriangle className="h-3 w-3" /> {Math.abs(days)}d overdue
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-foreground leading-snug">{gap.title}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-muted-foreground">
              {site && <Link href={`/sites/${site.id}`} className="flex items-center gap-1 hover:text-primary"><MapPin className="h-3 w-3" />{site.name}</Link>}
              {asset && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{asset.name}</span>}
              <span className="flex items-center gap-1"><ShieldAlert className="h-3 w-3" />{gap.requirementCategory}</span>
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Due {format(new Date(gap.dueDate), 'MMM d, yyyy')}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {canUpload && <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => { const action=gapActions.find(item=>item.owner===currentUser.name); router.push(`/evidence/upload?action=${action?.id}&gap=${gap.id}`); }}>
              <Upload className="h-3.5 w-3.5" /> Upload Evidence
            </Button>}
            {canAssign && <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push(`/corrective-actions/new?gap=${gap.id}`)}>
              <Wrench className="h-3.5 w-3.5" /> Link Action
            </Button>}
            {canReopen && gap.closeoutStatus === 'Closed' && <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => { reopenPSIGap(gap.id); toast.success('PSI gap reopened for additional review'); }}>
              <RefreshCw className="h-3.5 w-3.5" /> Reopen Gap
            </Button>}
          </div>
        </div>

        {/* Lifecycle stepper */}
        {gap.closeoutStatus === 'Open' && gap.status !== 'Escalated' && (
          <div className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs text-muted-foreground mb-3 font-medium">Gap Lifecycle Progress</p>
            <div className="flex items-center gap-0">
              {LIFECYCLE_STEPS.map((step, i) => {
                const isComplete = i < stepIndex;
                const isCurrent = i === stepIndex;
                const isClickable = canTransitionTo(step.key) && !isComplete;
                return (
                  <div key={step.key} className="flex items-center flex-1 min-w-0">
                    <button
                      disabled={!isClickable && !isCurrent}
                      onClick={() => isClickable && handleStatusChange(step.key)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 px-2 py-2 rounded-lg flex-1 transition-all duration-150 min-w-0',
                        isComplete && 'text-emerald-600 dark:text-emerald-400',
                        isCurrent && 'text-primary font-semibold',
                        !isComplete && !isCurrent && 'text-muted-foreground',
                        isClickable && 'hover:bg-muted/50 cursor-pointer',
                        !isClickable && !isCurrent && 'opacity-50',
                      )}>
                      <div className={cn(
                        'h-7 w-7 rounded-full flex items-center justify-center transition-all',
                        isComplete && 'bg-emerald-100 dark:bg-emerald-950',
                        isCurrent && 'bg-primary/10 ring-2 ring-primary',
                        !isComplete && !isCurrent && 'bg-muted',
                      )}>
                        {isComplete ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.icon}
                      </div>
                      <span className="text-[10px] text-center leading-tight hidden sm:block">{step.label}</span>
                    </button>
                    {i < LIFECYCLE_STEPS.length - 1 && (
                      <div className={cn('h-0.5 flex-1 mx-1', i < stepIndex ? 'bg-emerald-300 dark:bg-emerald-700' : 'bg-border')} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Escalation banner */}
        {gap.status === 'Escalated' && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-300 dark:bg-red-950 dark:border-red-700 flex items-start gap-3">
            <AlertOctagon className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">Gap Escalated</p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{gap.escalationReason}</p>
            </div>
          </div>
        )}

        {/* Closed banner */}
        {gap.closeoutStatus === 'Closed' && gap.closedBy && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                Gap Closed — {gap.closedDate && format(new Date(gap.closedDate), 'MMMM d, yyyy')}
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                Closed by {gap.closedBy} · {gap.reviewStatus}
              </p>
              {gap.closeoutSummary && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 leading-relaxed">{gap.closeoutSummary}</p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-4">
            <Tabs defaultValue="overview">
              <TabsList className="h-8">
                <TabsTrigger value="overview" className="text-xs h-7">Overview</TabsTrigger>
                <TabsTrigger value="evidence" className="text-xs h-7">Evidence ({gapEvidence.length}/{gap.requiredEvidenceTypes.length})</TabsTrigger>
                <TabsTrigger value="actions" className="text-xs h-7">Actions ({gapActions.length})</TabsTrigger>
                <TabsTrigger value="linked" className="text-xs h-7">Linked ({gapAuditFindings.length + gapFieldNotes.length})</TabsTrigger>
                <TabsTrigger value="activity" className="text-xs h-7">Activity ({gapActivity.length})</TabsTrigger>
              </TabsList>

              {/* Overview */}
              <TabsContent value="overview" className="mt-4 space-y-4">
                <div className="bg-card border border-border rounded-xl p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Gap Description</h3>
                  <p className="text-sm leading-relaxed text-foreground">{gap.description}</p>
                </div>

                <div className="bg-card border border-border rounded-xl p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Missing Information</h3>
                  <ul className="space-y-1.5">
                    {gap.missingInformation.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground shrink-0 mt-0.5">{i + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Comment box */}
                <div className="bg-card border border-border rounded-xl p-4">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Comments</h3>
                  {gap.comments.length === 0 && !commentPosted && (
                    <p className="text-xs text-muted-foreground mb-3">No comments yet. Be the first to add a note.</p>
                  )}
                  {commentPosted && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs mb-3">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Comment added
                    </div>
                  )}
                  {gap.comments.length > 0 && <div className="mb-3 space-y-2">{gap.comments.map(item => <div key={item.id} className="rounded-md border bg-muted/30 p-2.5"><div className="flex items-center justify-between gap-2 text-[11px]"><span className="font-semibold">{item.author} · {item.authorRole}</span><span className="text-muted-foreground">{format(new Date(item.timestamp), 'MMM d, yyyy')}</span></div><p className="mt-1 text-xs leading-relaxed">{item.content}</p></div>)}</div>}
                  {canComment && <><div className="flex gap-2">
                    <Textarea
                      placeholder="Add a comment or note…"
                      value={comment} onChange={e => setComment(e.target.value)}
                      className="min-h-[60px] text-sm flex-1 resize-none"
                    />
                  </div>
                  <div className="flex justify-end mt-2">
                    <Button size="sm" variant="outline" disabled={!comment.trim()} className="h-7 text-xs gap-1.5" onClick={postComment}>
                      <MessageSquare className="h-3.5 w-3.5" /> Post Comment
                    </Button>
                  </div></>}
                </div>
              </TabsContent>

              {/* Evidence */}
              <TabsContent value="evidence" className="mt-4 space-y-4">
                {/* Evidence progress */}
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Evidence Progress</h3>
                    <span className="text-xs text-muted-foreground">{evidenceProgress}% complete</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-3">
                    <div className={cn('h-full rounded-full transition-all', evidenceProgress === 100 ? 'bg-emerald-500' : 'bg-primary')} style={{ width: `${evidenceProgress}%` }} />
                  </div>

                  <div className="space-y-2">
                    {gap.requiredEvidenceTypes.map(type => {
                      const uploaded = gapEvidence.find(e => e.evidenceType === type);
                      return (
                        <div key={type} className={cn('flex items-center justify-between p-2.5 rounded-lg border', uploaded ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800' : 'bg-muted/30 border-border')}>
                          <div className="flex items-center gap-2">
                            {uploaded ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}
                            <span className="text-sm font-medium">{type}</span>
                          </div>
                          {uploaded ? (
                            <div className="flex items-center gap-2 text-xs">
                              <EvidenceStatusBadge status={uploaded.reviewStatus} />
                              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => router.push(`/evidence?item=${uploaded.id}`)}>
                                <Eye className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : canUpload ? (
                            <Button size="sm" variant="outline" className="h-6 text-xs gap-1" onClick={() => { const action=gapActions.find(item=>item.owner===currentUser.name); router.push(`/evidence/upload?action=${action?.id}&gap=${gap.id}`); }}>
                              <Upload className="h-3 w-3" /> Upload
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">Not uploaded</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {gapEvidence.length > 0 && (
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-border">
                      <h3 className="text-xs font-semibold">Uploaded Evidence Files</h3>
                    </div>
                    <div className="divide-y divide-border">
                      {gapEvidence.map(ev => (
                        <div key={ev.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium">{ev.mockFileName || ev.id}</p>
                              <p className="text-[10px] text-muted-foreground">{ev.evidenceType} · Uploaded {format(new Date(ev.uploadDate), 'MMM d, yyyy')}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <EvidenceStatusBadge status={ev.reviewStatus} />
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => downloadText(ev.mockFileName || `${ev.id}.txt`, `Mock evidence file\n${ev.title}\nType: ${ev.evidenceType}\nUploaded by: ${ev.uploadedBy}\nStatus: ${ev.reviewStatus}`)}>
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {canUpload && <Button className="w-full h-9 text-sm gap-2" variant="outline" onClick={() => { const action=gapActions.find(item=>item.owner===currentUser.name); router.push(`/evidence/upload?action=${action?.id}&gap=${gap.id}`); }}>
                  <FilePlus className="h-4 w-4" /> Upload New Evidence File
                </Button>}
              </TabsContent>

              {/* Corrective Actions */}
              <TabsContent value="actions" className="mt-4 space-y-4">
                {gapActions.length === 0 ? (
                  <div className="text-center py-12 bg-card border border-border rounded-xl">
                    <Wrench className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="font-medium text-sm">No corrective actions linked</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Create an action to track remediation work for this gap.</p>
                    <Button size="sm" className="gap-1.5 text-xs" onClick={() => router.push(`/corrective-actions/new?gap=${gap.id}`)}>
                      <Plus className="h-3.5 w-3.5" /> Create Corrective Action
                    </Button>
                  </div>
                ) : (
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    {gapActions.map((action, i) => (
                      <div key={action.id} className={cn('p-4 hover:bg-muted/30 transition-colors', i < gapActions.length - 1 && 'border-b border-border')}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Link href={`/corrective-actions?action=${action.id}`} className="font-mono text-xs text-primary hover:underline">{action.id}</Link>
                              <span className="text-xs text-muted-foreground">·</span>
                              <span className={cn('text-xs px-1.5 py-0.5 rounded border',
                                action.priority === 'Critical' ? 'bg-red-50 text-red-700 border-red-200' :
                                action.priority === 'High' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                'bg-muted text-muted-foreground border-border')}>
                                {action.priority}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-foreground">{action.title}</p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1"><User className="h-3 w-3" />{action.owner}</div>
                              <div className="flex items-center gap-1"><Clock className="h-3 w-3" />Due {format(new Date(action.dueDate), 'MMM d')}</div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right space-y-1.5">
                            <div className="text-[11px] text-muted-foreground">{action.percentComplete}% complete</div>
                            <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${action.percentComplete}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Linked records */}
              <TabsContent value="linked" className="mt-4 space-y-4">
                {gapAuditFindings.length > 0 && (
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold">Audit Findings ({gapAuditFindings.length})</span>
                    </div>
                    {gapAuditFindings.map(f => (
                      <div key={f.id} className="px-4 py-3 hover:bg-muted/30 border-b last:border-b-0 border-border">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <Link href="/audit-findings" className="font-mono text-xs text-primary hover:underline">{f.id}</Link>
                              <RiskBadge level={f.riskLevel} />
                            </div>
                            <p className="text-sm font-medium">{f.title}</p>
                            <p className="text-[10px] text-muted-foreground">{f.auditName}</p>
                          </div>
                          <Link href="/audit-findings" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-7 text-xs gap-1')}>
                            <Eye className="h-3 w-3" /> View
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {gapFieldNotes.length > 0 && (
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-border flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold">Field Notes ({gapFieldNotes.length})</span>
                    </div>
                    {gapFieldNotes.map(n => (
                      <div key={n.id} className="px-4 py-3 hover:bg-muted/30 border-b last:border-b-0 border-border">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono text-xs text-primary">{n.id}</span>
                          <RiskBadge level={n.riskFlag} />
                        </div>
                        <p className="text-sm font-medium">{n.observation}</p>
                        <p className="text-[10px] text-muted-foreground">{n.submittedBy} · {format(new Date(n.timestamp), 'MMM d, yyyy')}</p>
                      </div>
                    ))}
                  </div>
                )}

                {gapAuditFindings.length === 0 && gapFieldNotes.length === 0 && (
                  <div className="text-center py-12 bg-card border border-border rounded-xl">
                    <Link2 className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="font-medium text-sm">No linked records</p>
                    <p className="text-xs text-muted-foreground mt-1">Link audit findings or field notes to this gap.</p>
                  </div>
                )}
              </TabsContent>

              {/* Activity */}
              <TabsContent value="activity" className="mt-4">
                <div className="bg-card border border-border rounded-xl p-4">
                  <ActivityTimeline events={gapActivity} maxItems={30} showDate />
                  {gapActivity.length === 0 && (
                    <p className="text-xs text-muted-foreground">No activity recorded for this gap yet.</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Key Details */}
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Key Details</h3>
              {[
                { label: 'Gap ID', value: <span className="font-mono">{gap.id}</span> },
                { label: 'Risk Level', value: <RiskBadge level={gap.riskLevel} /> },
                { label: 'Status', value: <StatusBadge status={gap.status} /> },
                { label: 'Category', value: gap.requirementCategory },
                { label: 'Source', value: gap.source },
                { label: 'Date Identified', value: format(new Date(gap.dateIdentified), 'MMM d, yyyy') },
                { label: 'Target Date', value: <span className={isOverdue ? 'text-red-600 font-medium' : ''}>{format(new Date(gap.dueDate), 'MMM d, yyyy')}</span> },
                { label: 'Created By', value: gap.createdBy },
              ].map(row => (
                <div key={row.label} className="flex items-start justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground shrink-0">{row.label}</span>
                  <span className="text-[11px] font-medium text-right">{row.value}</span>
                </div>
              ))}
            </div>

            {/* Owner */}
            <div className="bg-card border border-border rounded-xl p-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Owner</h3>
              <div className="flex items-center gap-2.5">
                <UserAvatar name={gap.owner} size="md" />
                <div>
                  <p className="text-sm font-medium">{gap.owner}</p>
                  <p className="text-[10px] text-muted-foreground">Responsible Owner</p>
                </div>
              </div>
            </div>

            {/* Evidence Summary */}
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Evidence</h3>
                <span className="text-xs text-muted-foreground">{evidenceProgress}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden mb-2">
                <div className={cn('h-full rounded-full', evidenceProgress === 100 ? 'bg-emerald-500' : 'bg-primary')} style={{ width: `${evidenceProgress}%` }} />
              </div>
              <p className="text-[11px] text-muted-foreground">{gap.uploadedEvidenceIds.length} of {gap.requiredEvidenceTypes.length} evidence types uploaded</p>
              {canUpload && <Button variant="outline" size="sm" className="w-full mt-3 h-7 text-xs gap-1.5" onClick={() => { const action=gapActions.find(item=>item.owner===currentUser.name); router.push(`/evidence/upload?action=${action?.id}&gap=${gap.id}`); }}>
                <Upload className="h-3 w-3" /> Upload Evidence
              </Button>}
            </div>

            {/* Quick Actions */}
            {gap.closeoutStatus === 'Open' && (
              <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Actions</h3>
                {canTransitionTo('Under Review') && gap.status === 'Evidence Pending' && (
                  <Button variant="outline" size="sm" className="w-full h-8 text-xs gap-1.5 justify-start" onClick={() => handleStatusChange('Under Review')}>
                    <FileText className="h-3.5 w-3.5 text-indigo-600" /> Submit for Review
                  </Button>
                )}
                {canTransitionTo('Closed') && gap.status === 'Under Review' && (
                  <Button size="sm" className="w-full h-8 text-xs gap-1.5 justify-start bg-emerald-600 hover:bg-emerald-700" onClick={() => {
                    closePSIGap(gap.id, `Evidence reviewed and approved. ${gap.uploadedEvidenceIds.length} supporting file(s) verified.`, currentUser.name, new Date().toISOString().slice(0, 10));
                    toast.success('Gap closed with Compliance Manager approval and closeout record');
                  }}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Close Gap
                  </Button>
                )}
                <Link href={`/closeout-trail?gap=${gap.id}`} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'w-full h-8 text-xs gap-1.5 justify-start')}>
                  <ArrowRight className="h-3.5 w-3.5" /> View Closeout Trail
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
