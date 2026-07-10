'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, StatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import {
  FileSearch, Search, ArrowRight, Link2, Calendar, User, Eye,
  Building2, CheckCircle2, AlertTriangle, AlertOctagon, Plus, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, differenceInDays } from 'date-fns';
import type { AuditFinding, RiskLevel } from '@/lib/types';

export default function AuditFindingsPage() {
  const router = useRouter();
  const { auditFindings, sites, psiGaps, correctiveActions } = useAppStore();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | ''>('');
  const [siteFilter, setSiteFilter] = useState('');
  const [closeoutFilter, setCloseoutFilter] = useState('');
  const [selected, setSelected] = useState<AuditFinding | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filtered = auditFindings.filter(f => {
    const matchSearch = !search || [f.id, f.title, f.auditName, f.requirementCategory, f.owner]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchRisk = !riskFilter || f.riskLevel === riskFilter;
    const matchSite = !siteFilter || f.siteId === siteFilter;
    const matchCloseout = !closeoutFilter || f.closeoutStatus === closeoutFilter;
    return matchSearch && matchRisk && matchSite && matchCloseout;
  });

  // Group by audit
  const audits = Array.from(new Set(filtered.map(f => f.auditName)));

  return (
    <AppShell breadcrumbs={[{ label: 'Audit Findings' }]}>
      <div className="p-6 max-w-[1200px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Audit Findings</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              External and internal audit findings linked to PSI gaps and corrective actions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push('/audit-findings/new')}>
              <Plus className="h-3.5 w-3.5" /> Log Finding
            </Button>
          </div>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Findings', value: auditFindings.length, icon: <FileSearch className="h-4 w-4" />, cls: 'text-foreground' },
            { label: 'Critical / High', value: auditFindings.filter(f => f.riskLevel === 'critical' || f.riskLevel === 'high').length, icon: <AlertOctagon className="h-4 w-4" />, cls: 'text-red-600' },
            { label: 'Open', value: auditFindings.filter(f => f.closeoutStatus === 'Open').length, icon: <AlertTriangle className="h-4 w-4" />, cls: 'text-amber-600' },
            { label: 'Resolved', value: auditFindings.filter(f => f.closeoutStatus === 'Closed').length, icon: <CheckCircle2 className="h-4 w-4" />, cls: 'text-emerald-600' },
          ].map(m => (
            <div key={m.label} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground">{m.label}</p>
                <div className={cn('text-muted-foreground', m.cls)}>{m.icon}</div>
              </div>
              <p className={cn('text-2xl font-bold', m.cls)}>{m.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search findings…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          {[
            { value: riskFilter, onChange: (v: string) => setRiskFilter(v as RiskLevel | ''), placeholder: 'All Risk Levels', options: ['critical', 'high', 'medium', 'low'].map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })) },
            { value: siteFilter, onChange: (v: string) => setSiteFilter(v), placeholder: 'All Sites', options: sites.map(s => ({ value: s.id, label: s.siteCode })) },
            { value: closeoutFilter, onChange: (v: string) => setCloseoutFilter(v), placeholder: 'All Statuses', options: ['Open', 'In Progress', 'Closed'].map(v => ({ value: v, label: v })) },
          ].map((f, i) => (
            <select key={i} value={f.value} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => f.onChange(e.target.value)}
              className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">{f.placeholder}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>

        {/* Grouped by audit */}
        <div className="space-y-6">
          {audits.map(auditName => {
            const auditItems = filtered.filter(f => f.auditName === auditName);
            return (
              <div key={auditName}>
                <div className="flex items-center gap-2 mb-3">
                  <FileSearch className="h-4 w-4 text-muted-foreground" />
                  <h2 className="font-semibold text-sm">{auditName}</h2>
                  <span className="text-xs text-muted-foreground">({auditItems.length} findings)</span>
                </div>
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        {['Finding ID', 'Title', 'Site', 'Category', 'Risk', 'Owner', 'Due Date', 'Status', ''].map(h => (
                          <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {auditItems.map(finding => {
                        const site = sites.find(s => s.id === finding.siteId);
                        const days = differenceInDays(new Date(finding.dueDate), new Date());
                        const isOverdue = days < 0 && finding.closeoutStatus !== 'Closed';
                        const linkedGap = psiGaps.find(g => g.id === finding.linkedPSIGapId);
                        return (
                          <tr key={finding.id}
                            className="border-b border-border hover:bg-muted/30 transition-colors group cursor-pointer"
                            onClick={() => { setSelected(finding); setDrawerOpen(true); }}
                          >
                            <td className="px-4 py-3 font-mono text-primary">{finding.id}</td>
                            <td className="px-4 py-3 max-w-[200px]">
                              <p className="line-clamp-2 text-foreground font-medium">{finding.title}</p>
                              {linkedGap && (
                                <div className="flex items-center gap-1 mt-0.5 text-primary">
                                  <Link2 className="h-2.5 w-2.5" />
                                  <span className="text-[10px]">{linkedGap.id}</span>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{site?.siteCode}</td>
                            <td className="px-4 py-3 text-muted-foreground">{finding.requirementCategory}</td>
                            <td className="px-4 py-3"><RiskBadge level={finding.riskLevel} /></td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <UserAvatar name={finding.owner} size="xs" />
                                <span className="text-muted-foreground">{finding.owner.split(' ')[0]}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={cn(
                                isOverdue ? 'text-red-600 font-medium' :
                                days <= 7 ? 'text-amber-600 font-medium' :
                                'text-muted-foreground'
                              )}>
                                {finding.closeoutStatus === 'Closed' ? format(new Date(finding.dueDate), 'MMM d') :
                                  isOverdue ? `${Math.abs(days)}d over` : `${days}d`}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={cn('text-[11px] px-1.5 py-0.5 rounded border font-medium',
                                finding.closeoutStatus === 'Closed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                finding.closeoutStatus === 'In Progress' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' :
                                'bg-slate-100 text-slate-700 border-slate-300')}>
                                {finding.closeoutStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100" />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <FileSearch className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="font-medium mb-1">No audit findings found</p>
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setRiskFilter(''); setSiteFilter(''); setCloseoutFilter(''); }}>
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-xl max-h-[calc(100vh-3.5rem)] overflow-y-auto p-4">
          {selected && (() => {
            const site = sites.find(s => s.id === selected.siteId);
            const linkedGap = psiGaps.find(g => g.id === selected.linkedPSIGapId);
            const linkedAction = correctiveActions.find(a => a.id === selected.linkedCorrectiveActionId);
            return (
              <>
                <SheetHeader className="pb-4">
                  <SheetTitle className="text-base">{selected.id}</SheetTitle>
                  <SheetDescription className="text-xs">{selected.auditName}</SheetDescription>
                </SheetHeader>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <RiskBadge level={selected.riskLevel} />
                    <span className={cn('text-[11px] px-1.5 py-0.5 rounded border font-medium',
                      selected.closeoutStatus === 'Closed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      selected.closeoutStatus === 'In Progress' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' :
                      'bg-slate-100 text-slate-700 border-slate-300')}>
                      {selected.closeoutStatus}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm leading-snug">{selected.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{selected.findingDescription}</p>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Evidence Needed</p>
                    <ul className="space-y-1">
                      {selected.evidenceNeeded.map((e, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground shrink-0" />
                          {e}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {[
                      { label: 'Site', value: site?.name },
                      { label: 'Owner', value: selected.owner },
                      { label: 'Reviewer', value: selected.reviewer || '—' },
                      { label: 'Audit Date', value: format(new Date(selected.auditDate), 'MMM d, yyyy') },
                      { label: 'Due Date', value: format(new Date(selected.dueDate), 'MMM d, yyyy') },
                      { label: 'Category', value: selected.requirementCategory },
                    ].map(r => (
                      <div key={r.label}>
                        <p className="text-muted-foreground">{r.label}</p>
                        <p className="font-medium mt-0.5">{r.value}</p>
                      </div>
                    ))}
                  </div>

                  {linkedGap && (
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 dark:bg-blue-950 dark:border-blue-800">
                      <p className="text-[11px] text-blue-600 mb-1 font-medium">Linked PSI Gap</p>
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">{linkedGap.id}</p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">{linkedGap.title}</p>
                      <Button variant="ghost" size="sm" className="mt-2 h-7 text-xs gap-1 text-blue-700 hover:text-blue-800 p-0"
                        onClick={() => { setDrawerOpen(false); router.push(`/psi-gaps/${linkedGap.id}`); }}>
                        View gap <ArrowRight className="h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  {linkedAction && (
                    <div className="p-3 rounded-lg bg-violet-50 border border-violet-200 dark:bg-violet-950 dark:border-violet-800">
                      <p className="text-[11px] text-violet-600 mb-1 font-medium">Linked Corrective Action</p>
                      <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">{linkedAction.id}</p>
                      <p className="text-xs text-violet-600 dark:text-violet-400">{linkedAction.title}</p>
                    </div>
                  )}

                  {!linkedGap && (
                    <Button className="w-full text-xs h-8 gap-1.5" variant="outline" onClick={() => { setDrawerOpen(false); router.push(`/psi-gaps/new?audit=${selected.id}&title=${encodeURIComponent(selected.title)}&site=${selected.siteId}`); }}>
                      <Link2 className="h-3.5 w-3.5" /> Link to PSI Gap
                    </Button>
                  )}
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
