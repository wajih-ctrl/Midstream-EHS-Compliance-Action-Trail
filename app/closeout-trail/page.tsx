'use client';

import { Suspense, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, EvidenceStatusBadge, StatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CheckSquare, Search, Eye, Download, ChevronRight, Calendar,
  FileText, CheckCircle2, FileCheck, AlertTriangle, User, Clock,
  ShieldAlert, Link2, Building2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format } from 'date-fns';

function CloseoutTrailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { psiGaps, sites, evidence, correctiveActions, currentRole } = useAppStore();

  const gapParam = searchParams.get('gap') || '';
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Open' | 'Closed' | ''>('');
  const [siteFilter, setSiteFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string>(gapParam);

  const filtered = useMemo(() => psiGaps.filter(g => {
    const matchSearch = !search || [g.id, g.title, g.owner, g.requirementCategory]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || g.closeoutStatus === statusFilter;
    const matchSite = !siteFilter || g.siteId === siteFilter;
    return matchSearch && matchStatus && matchSite;
  }), [psiGaps, search, statusFilter, siteFilter]);

  const selectedGap = psiGaps.find(g => g.id === selectedId);
  const selectedEvidence = selectedGap ? evidence.filter(e => selectedGap.uploadedEvidenceIds.includes(e.id)) : [];
  const selectedActions = selectedGap ? correctiveActions.filter(a => selectedGap.linkedCorrectiveActionIds.includes(a.id)) : [];

  const stats = useMemo(() => ({
    closed: psiGaps.filter(g => g.closeoutStatus === 'Closed').length,
    open: psiGaps.filter(g => g.closeoutStatus === 'Open').length,
    underReview: psiGaps.filter(g => g.status === 'Under Review').length,
    evidencePending: psiGaps.filter(g => g.status === 'Evidence Pending').length,
  }), [psiGaps]);

  return (
    <AppShell breadcrumbs={[{ label: 'Closeout Trail' }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Closeout Trail</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Full audit trail for PSI gap closure — evidence chain, review decisions, corrective actions, and closure records.
            </p>
          </div>
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('closeout-trail', filtered.map(g => ({ ID: g.id, Title: g.title, Owner: g.owner, Status: g.status, Closeout: g.closeoutStatus, ClosedDate: g.closedDate || '', ClosedBy: g.closedBy || '' })))}>
            <Download className="h-3.5 w-3.5" /> Export Trail
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Open', value: stats.open, cls: 'text-slate-700', bg: 'bg-slate-50', action: () => setStatusFilter('Open') },
            { label: 'Evidence Pending', value: stats.evidencePending, cls: 'text-violet-700', bg: 'bg-violet-50', action: () => {} },
            { label: 'Under Review', value: stats.underReview, cls: 'text-indigo-700', bg: 'bg-indigo-50', action: () => { const match = psiGaps.find(g => g.status === 'Under Review'); if (match) setSelectedId(match.id); } },
            { label: 'Closed', value: stats.closed, cls: 'text-emerald-700', bg: 'bg-emerald-50', action: () => setStatusFilter('Closed') },
          ].map(m => (
            <button key={m.label} onClick={m.action}
              className={cn('rounded-xl p-4 border border-border text-left transition-shadow hover:shadow-md', m.bg, 'dark:bg-card')}>
              <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
              <p className={cn('text-2xl font-bold', m.cls)}>{m.value}</p>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search gaps…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          <select value={statusFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value as 'Open' | 'Closed' | '')}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">Open + Closed</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>
          <select value={siteFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSiteFilter(e.target.value)}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">All Sites</option>
            {sites.map(s => (
              <option key={s.id} value={s.id}>{s.siteCode}</option>
            ))}
          </select>
        </div>

        {/* Split pane */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Gap list */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-border bg-muted/40">
              <p className="text-xs font-medium text-muted-foreground">{filtered.length} gaps</p>
            </div>
            <div className="overflow-y-auto max-h-[600px]">
              {filtered.map(gap => {
                  const site = sites.find(s => s.id === gap.siteId);
                const isSelected = selectedId === gap.id;
                const evidenceCount = gap.uploadedEvidenceIds.length;
                const requiredCount = gap.requiredEvidenceTypes.length;
                return (
                  <button key={gap.id} onClick={() => setSelectedId(gap.id)}
                    className={cn(
                      'w-full text-left p-4 border-b border-border transition-colors',
                      isSelected ? 'bg-primary/5 border-l-2 border-l-primary' : 'hover:bg-muted/30',
                    )}>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-primary font-semibold shrink-0">{gap.id}</span>
                        <RiskBadge level={gap.riskLevel} />
                      </div>
                      <StatusBadge status={gap.status} />
                    </div>
                    <p className="text-xs font-medium text-foreground line-clamp-1 mb-1">{gap.title}</p>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span>{site?.siteCode}</span>
                      <span>{evidenceCount}/{requiredCount} evidence</span>
                      {gap.closeoutStatus === 'Closed' && (
                        <span className="flex items-center gap-0.5 text-emerald-600">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Closed
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="text-center py-10 text-muted-foreground text-xs">
                  No gaps match current filters
                </div>
              )}
            </div>
          </div>

          {/* Trail detail */}
          <div className="lg:col-span-3 space-y-4">
            {selectedGap ? (
              <>
                {/* Gap header */}
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-sm font-bold text-primary">{selectedGap.id}</span>
                        <RiskBadge level={selectedGap.riskLevel} />
                        <StatusBadge status={selectedGap.status} />
                      </div>
                      <h2 className="text-sm font-semibold text-foreground">{selectedGap.title}</h2>
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 shrink-0"
                      onClick={() => router.push(`/psi-gaps/${selectedGap.id}`)}>
                      <Eye className="h-3.5 w-3.5" /> View Gap
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="text-muted-foreground">Owner</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <UserAvatar name={selectedGap.owner} size="xs" />
                        <span className="font-medium">{selectedGap.owner.split(' ')[0]}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Category</p>
                      <p className="font-medium mt-0.5 truncate">{selectedGap.requirementCategory}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Target Date</p>
                      <p className="font-medium mt-0.5">{format(new Date(selectedGap.dueDate), 'MMM d, yyyy')}</p>
                    </div>
                  </div>
                </div>

                {/* Closeout success banner */}
                {selectedGap.closeoutStatus === 'Closed' && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950 dark:border-emerald-800">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                        Gap Closed — {selectedGap.closedDate && format(new Date(selectedGap.closedDate), 'MMMM d, yyyy')}
                      </p>
                    </div>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      Closed by {selectedGap.closedBy} · Review decision: {selectedGap.reviewStatus}
                    </p>
                    {selectedGap.closeoutSummary && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1.5 leading-relaxed">{selectedGap.closeoutSummary}</p>
                    )}
                  </div>
                )}

                {/* Evidence chain */}
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-border bg-muted/40">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs font-semibold">Evidence Chain</span>
                        <span className="text-xs text-muted-foreground">
                          ({selectedGap.uploadedEvidenceIds.length}/{selectedGap.requiredEvidenceTypes.length} uploaded)
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="divide-y divide-border">
                    {selectedGap.requiredEvidenceTypes.map(type => {
                      const ev = selectedEvidence.find(e => e.evidenceType === type);
                      return (
                        <div key={type} className="flex items-center justify-between px-4 py-3">
                          <div className="flex items-center gap-3">
                            {ev ? (
                              <FileCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                            )}
                            <div>
                              <p className="text-xs font-medium">{type}</p>
                              {ev && (
                                <p className="text-[10px] text-muted-foreground">
                                  {ev.mockFileName} · {ev.uploadedBy} · {format(new Date(ev.uploadDate), 'MMM d, yyyy')}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="shrink-0">
                            {ev ? (
                              <EvidenceStatusBadge status={ev.reviewStatus} />
                            ) : (
                              <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">Missing</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Linked actions */}
                {selectedActions.length > 0 && (
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-border bg-muted/40">
                      <div className="flex items-center gap-2">
                        <Link2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs font-semibold">Linked Corrective Actions ({selectedActions.length})</span>
                      </div>
                    </div>
                    {selectedActions.map(a => (
                      <div key={a.id} className="flex items-center justify-between px-4 py-3 border-b last:border-b-0 border-border hover:bg-muted/30 transition-colors">
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <Link href={`/corrective-actions`} className="font-mono text-xs text-primary hover:underline">{a.id}</Link>
                          </div>
                          <p className="text-xs font-medium">{a.title}</p>
                          <p className="text-[10px] text-muted-foreground">{a.owner} · Due {format(new Date(a.dueDate), 'MMM d, yyyy')}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[10px] text-muted-foreground mb-1">{a.percentComplete}%</div>
                          <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className={cn('h-full rounded-full', a.percentComplete === 100 ? 'bg-emerald-500' : 'bg-primary')}
                              style={{ width: `${a.percentComplete}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Activity trail */}
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs font-semibold">Full Activity Trail ({selectedGap.activityHistory.length} events)</span>
                  </div>
                  <ActivityTimeline events={selectedGap.activityHistory} maxItems={20} showDate />
                </div>
              </>
            ) : (
              <div className="bg-card border border-border rounded-xl flex items-center justify-center h-64 text-center">
                <div>
                  <CheckSquare className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="font-medium text-sm">Select a gap to view its closeout trail</p>
                  <p className="text-xs text-muted-foreground mt-1">Evidence chain, review decisions, and full activity history</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function CloseoutTrailPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading closeout trail...</div>}><CloseoutTrailContent /></Suspense>;
}
