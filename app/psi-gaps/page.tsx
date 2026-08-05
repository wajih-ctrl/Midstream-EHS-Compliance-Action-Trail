'use client';

import { Suspense, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, StatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ShieldAlert, Search, Plus, SlidersHorizontal, X, Eye,
  AlertOctagon, AlertTriangle, CheckCircle2, Clock, ChevronDown,
  ChevronUp, Download, Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format, differenceInDays } from 'date-fns';
import type { RiskLevel, PSIGapStatus } from '@/lib/types';
import { hasCapability } from '@/lib/permissions';

type SortField = 'id' | 'title' | 'riskLevel' | 'dueDate' | 'status' | 'owner';
type SortDir = 'asc' | 'desc';

const RISK_LEVELS: RiskLevel[] = ['critical', 'high', 'medium', 'low'];
const STATUSES: PSIGapStatus[] = ['Open', 'Assigned', 'In Progress', 'Evidence Pending', 'Under Review', 'Overdue', 'Escalated', 'Closed'];
const CATEGORIES = ['Process Safety Information', 'Mechanical Integrity', 'Operating Procedures', 'Management of Change', 'Emergency Response', 'Training/Competency', 'Equipment Documentation'];

const RISK_SORT_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

function PSIGapsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { psiGaps, sites, fieldNotes, correctiveActions, currentRole, currentUser } = useAppStore();
  const canCreate = hasCapability(currentRole, 'createPSIGap');
  const visibleGaps = useMemo(() => currentRole === 'Field Supervisor'
    ? psiGaps.filter(gap => fieldNotes.some(note => note.submittedBy === currentUser.name && gap.linkedFieldNoteIds.includes(note.id)))
    : currentRole === 'EHS Manager'
      ? psiGaps.filter(gap => currentUser.assignedSites.includes(gap.siteId))
    : currentRole === 'Operations Manager'
      ? psiGaps.filter(gap => correctiveActions.some(action => action.owner === currentUser.name && action.linkedPSIGapId === gap.id))
      : psiGaps, [correctiveActions, currentRole, currentUser.name, fieldNotes, psiGaps]);

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | ''>(
    (searchParams.get('risk') as RiskLevel) || ''
  );
  const [statusFilter, setStatusFilter] = useState<PSIGapStatus | ''>(
    (searchParams.get('status') as PSIGapStatus) || ''
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [siteFilter, setSiteFilter] = useState(searchParams.get('site') || '');
  const [closeoutFilter, setCloseoutFilter] = useState<'Open' | 'Closed' | ''>('');
  const priorityFilter = searchParams.get('priority') === 'high';
  const [dueWeekOnly, setDueWeekOnly] = useState(false);
  const [sortField, setSortField] = useState<SortField>('riskLevel');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let items = visibleGaps.filter(g => {
      const matchSearch = !search || [g.id, g.title, g.owner, g.requirementCategory, g.equipmentSystem]
        .some(v => v.toLowerCase().includes(search.toLowerCase()));
      const matchRisk = priorityFilter ? (g.riskLevel === 'high' || g.riskLevel === 'critical') : (!riskFilter || g.riskLevel === riskFilter);
      const matchStatus = !statusFilter || g.status === statusFilter;
      const matchCategory = !categoryFilter || g.requirementCategory === categoryFilter;
      const matchSite = !siteFilter || g.siteId === siteFilter;
      const matchCloseout = !closeoutFilter || g.closeoutStatus === closeoutFilter;
      const daysUntilDue = differenceInDays(new Date(g.dueDate), new Date());
      const matchDueWeek = !dueWeekOnly || (g.closeoutStatus === 'Open' && daysUntilDue >= 0 && daysUntilDue <= 7);
      return matchSearch && matchRisk && matchStatus && matchCategory && matchSite && matchCloseout && matchDueWeek;
    });

    items.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'riskLevel': cmp = RISK_SORT_ORDER[a.riskLevel] - RISK_SORT_ORDER[b.riskLevel]; break;
        case 'dueDate': cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(); break;
        case 'status': cmp = a.status.localeCompare(b.status); break;
        case 'owner': cmp = a.owner.localeCompare(b.owner); break;
        case 'id': cmp = a.id.localeCompare(b.id); break;
        case 'title': cmp = a.title.localeCompare(b.title); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return items;
  }, [visibleGaps, search, riskFilter, statusFilter, categoryFilter, siteFilter, closeoutFilter, dueWeekOnly, sortField, sortDir, priorityFilter]);

  const stats = useMemo(() => ({
    total: visibleGaps.filter(g => g.closeoutStatus === 'Open').length,
    critical: visibleGaps.filter(g => g.riskLevel === 'critical' && g.closeoutStatus === 'Open').length,
    overdue: visibleGaps.filter(g => g.status === 'Overdue' || (g.closeoutStatus === 'Open' && differenceInDays(new Date(g.dueDate), new Date()) < 0)).length,
    dueThisWeek: visibleGaps.filter(g => {
      const d = differenceInDays(new Date(g.dueDate), new Date());
      return g.closeoutStatus === 'Open' && d >= 0 && d <= 7;
    }).length,
    closed: visibleGaps.filter(g => g.closeoutStatus === 'Closed').length,
  }), [visibleGaps]);

  const activeFilters = [
    riskFilter && { label: `Risk: ${riskFilter}`, clear: () => setRiskFilter('') },
    statusFilter && { label: `Status: ${statusFilter}`, clear: () => setStatusFilter('') },
    categoryFilter && { label: `Category: ${categoryFilter.slice(0, 20)}...`, clear: () => setCategoryFilter('') },
    siteFilter && { label: `Site: ${sites.find(s => s.id === siteFilter)?.siteCode || siteFilter}`, clear: () => setSiteFilter('') },
    closeoutFilter && { label: `Closeout: ${closeoutFilter}`, clear: () => setCloseoutFilter('') },
    dueWeekOnly && { label: 'Due this week', clear: () => setDueWeekOnly(false) },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ChevronDown className="h-3 w-3 opacity-30" />;
    return sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  }

  return (
    <AppShell breadcrumbs={[{ label: 'PSI Gaps' }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">PSI Gaps</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              All process safety information gaps across operating sites — track status, evidence, and closeout progress.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => downloadCsv('psi-gaps', filtered.map(g => ({ ID: g.id, Title: g.title, Category: g.requirementCategory, Risk: g.riskLevel, Owner: g.owner, Due: g.dueDate, Status: g.status, Closeout: g.closeoutStatus })))}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            {canCreate && <Button size="sm" className="gap-1.5 text-xs h-8" onClick={() => router.push('/psi-gaps/new')}>
              <Plus className="h-3.5 w-3.5" /> Add PSI Gap
            </Button>}
          </div>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: `${stats.total} Open`, icon: <ShieldAlert className="h-3.5 w-3.5" />, cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300', action: () => setCloseoutFilter('Open') },
            { label: `${stats.critical} Critical`, icon: <AlertOctagon className="h-3.5 w-3.5" />, cls: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400', action: () => setRiskFilter('critical') },
            { label: `${stats.overdue} Overdue`, icon: <AlertTriangle className="h-3.5 w-3.5" />, cls: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-400', action: () => setStatusFilter('Overdue') },
            { label: `${stats.dueThisWeek} Due This Week`, icon: <Clock className="h-3.5 w-3.5" />, cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400', action: () => { setDueWeekOnly(true); setSortField('dueDate'); setSortDir('asc'); } },
            { label: `${stats.closed} Closed`, icon: <CheckCircle2 className="h-3.5 w-3.5" />, cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400', action: () => setCloseoutFilter('Closed') },
          ].map(s => (
            <button key={s.label} onClick={s.action}
              className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-transparent hover:border-current/20 transition-colors', s.cls)}>
              {s.icon} {s.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search gaps..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>

          {[
            {
              value: riskFilter, onChange: (v: string) => setRiskFilter(v as RiskLevel | ''),
              placeholder: 'All Risk Levels',
              options: RISK_LEVELS.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })),
            },
            {
              value: statusFilter, onChange: (v: string) => setStatusFilter(v as PSIGapStatus | ''),
              placeholder: 'All Statuses', options: STATUSES.map(s => ({ value: s, label: s })),
            },
            {
              value: siteFilter, onChange: (v: string) => setSiteFilter(v),
              placeholder: 'All Sites', options: sites.map(s => ({ value: s.id, label: s.siteCode })),
            },
            {
              value: categoryFilter, onChange: (v: string) => setCategoryFilter(v),
              placeholder: 'All Categories', options: CATEGORIES.map(c => ({ value: c, label: c })),
            },
            {
              value: closeoutFilter, onChange: (v: string) => setCloseoutFilter(v as 'Open' | 'Closed' | ''),
              placeholder: 'Open + Closed', options: [{ value: 'Open', label: 'Open' }, { value: 'Closed', label: 'Closed' }],
            },
          ].map((f, i) => (
            <select key={i} value={f.value} onChange={e => f.onChange(e.target.value)}
              className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">{f.placeholder}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>

        {activeFilters.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
            {activeFilters.map(f => (
              <span key={f.label} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                {f.label}
                <button onClick={f.clear}><X className="h-3 w-3" /></button>
              </span>
            ))}
            <button onClick={() => { setSearch(''); setRiskFilter(''); setStatusFilter(''); setCategoryFilter(''); setSiteFilter(''); setCloseoutFilter(''); setDueWeekOnly(false); }}
              className="text-xs text-muted-foreground hover:text-foreground">
              Clear all
            </button>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{filtered.length} gap{filtered.length !== 1 ? 's' : ''} shown</p>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {[
                    { label: 'Gap ID', field: 'id' as SortField },
                    { label: 'Title', field: 'title' as SortField },
                    { label: 'Site', field: null },
                    { label: 'Category', field: null },
                    { label: 'Risk', field: 'riskLevel' as SortField },
                    { label: 'Owner', field: 'owner' as SortField },
                    { label: 'Due Date', field: 'dueDate' as SortField },
                    { label: 'Evidence', field: null },
                    { label: 'Status', field: 'status' as SortField },
                    { label: '', field: null },
                  ].map(col => (
                    <th key={col.label}
                      className={cn('text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap', col.field && 'cursor-pointer select-none hover:text-foreground')}
                      onClick={col.field ? () => handleSort(col.field!) : undefined}
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        {col.field && <SortIcon field={col.field} />}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(gap => {
                  const site = sites.find(s => s.id === gap.siteId);
                  const days = differenceInDays(new Date(gap.dueDate), new Date());
                  const isOverdue = days < 0 && gap.closeoutStatus === 'Open';
                  const evidenceProgress = gap.requiredEvidenceTypes.length > 0
                    ? Math.round((gap.uploadedEvidenceIds.length / gap.requiredEvidenceTypes.length) * 100)
                    : 100;

                  return (
                    <tr key={gap.id} className={cn(
                      'border-b border-border transition-colors group',
                      gap.closeoutStatus === 'Closed' ? 'opacity-60' : 'hover:bg-muted/30',
                      isOverdue && 'bg-red-50/30 dark:bg-red-950/20',
                    )}>
                      <td className="px-4 py-3">
                        <Link href={`/psi-gaps/${gap.id}`} className="font-mono text-primary hover:underline font-medium">{gap.id}</Link>
                      </td>
                      <td className="px-4 py-3 max-w-[220px]">
                        <Link href={`/psi-gaps/${gap.id}`} className="hover:underline text-foreground block">
                          <span className="line-clamp-2 leading-snug">{gap.title}</span>
                        </Link>
                        <span className="text-[10px] text-muted-foreground">{gap.equipmentSystem.slice(0, 35)}{gap.equipmentSystem.length > 35 ? '…' : ''}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/sites/${gap.siteId}`} className="text-muted-foreground hover:text-primary">{site?.siteCode}</Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-muted-foreground">{gap.requirementCategory}</span>
                      </td>
                      <td className="px-4 py-3"><RiskBadge level={gap.riskLevel} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <UserAvatar name={gap.owner} size="xs" />
                          <span className="text-muted-foreground">{gap.owner.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {gap.closeoutStatus === 'Closed' ? (
                          <span className="text-muted-foreground">{format(new Date(gap.dueDate), 'MMM d')}</span>
                        ) : (
                          <span className={cn(
                            isOverdue ? 'text-red-600 dark:text-red-400 font-medium' :
                            days <= 7 ? 'text-amber-600 dark:text-amber-400 font-medium' :
                            'text-muted-foreground'
                          )}>
                            {isOverdue ? `${Math.abs(days)}d over` : days === 0 ? 'Today' : `${days}d`}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-[70px]">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className={cn('h-full rounded-full', evidenceProgress === 100 ? 'bg-emerald-500' : 'bg-primary')} style={{ width: `${evidenceProgress}%` }} />
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">{gap.uploadedEvidenceIds.length}/{gap.requiredEvidenceTypes.length}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={gap.status} /></td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100"
                          onClick={() => router.push(`/psi-gaps/${gap.id}`)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-16">
              <ShieldAlert className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-foreground mb-1">No PSI gaps found</p>
              <p className="text-sm text-muted-foreground mb-4">Adjust your filters or add a new gap.</p>
              <div className="flex items-center justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => { setSearch(''); setRiskFilter(''); setStatusFilter(''); setCategoryFilter(''); setSiteFilter(''); setCloseoutFilter(''); setDueWeekOnly(false); }}>
                  Clear filters
                </Button>
                {canCreate && <Button size="sm" onClick={() => router.push('/psi-gaps/new')} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" /> Add PSI Gap
                </Button>}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default function PSIGapsPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading PSI gaps...</div>}><PSIGapsContent /></Suspense>;
}
