'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, StatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  MapPin, Search, ShieldAlert, Wrench, FileSearch, Upload,
  LayoutGrid, List, SlidersHorizontal, X, ChevronRight,
  Calendar, User, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format } from 'date-fns';
import type { RiskLevel } from '@/lib/types';

const RISK_OPTIONS: RiskLevel[] = ['critical', 'high', 'medium', 'low'];
const SITE_TYPES = ['Compressor Station', 'Transmission Pipeline', 'Metering Station', 'Pump Station', 'Tank Battery'];

export default function SitesPage() {
  const router = useRouter();
  const { sites, psiGaps, correctiveActions, auditFindings, evidence, currentRole, currentUser } = useAppStore();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | ''>('');
  const [typeFilter, setTypeFilter] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  const liveSites = sites.filter(site => currentRole === 'Admin' || currentUser.assignedSites.includes(site.id)).map(site => ({
    ...site,
    openPSIGapCount: psiGaps.filter(g => g.siteId === site.id && g.closeoutStatus === 'Open').length,
    openCorrectiveActionCount: correctiveActions.filter(a => a.linkedSiteId === site.id && a.status !== 'Complete').length,
    linkedAuditFindingCount: auditFindings.filter(f => f.siteId === site.id).length,
    pendingEvidenceCount: evidence.filter(e => e.reviewStatus === 'Pending Review' && psiGaps.some(g => g.siteId === site.id && g.id === e.linkedPSIGapId)).length,
  }));

  const filtered = liveSites.filter(s => {
    const matchSearch = !search || [s.name, s.siteCode, s.location, s.siteType]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchRisk = !riskFilter || s.overallRiskLevel === riskFilter;
    const matchType = !typeFilter || s.siteType === typeFilter;
    return matchSearch && matchRisk && matchType;
  });

  const activeFilters = [
    riskFilter && { label: `Risk: ${riskFilter}`, clear: () => setRiskFilter('') },
    typeFilter && { label: `Type: ${typeFilter}`, clear: () => setTypeFilter('') },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  return (
    <AppShell breadcrumbs={[{ label: 'Sites & Assets' }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Sites & Assets</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Monitor compliance exposure, open actions, evidence status, and linked findings by location.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => downloadCsv('sites-and-assets', filtered.map(s => ({ Site: s.name, Code: s.siteCode, Location: s.location, Type: s.siteType, OpenGaps: s.openPSIGapCount, OpenActions: s.openCorrectiveActionCount, Findings: s.linkedAuditFindingCount, PendingEvidence: s.pendingEvidenceCount })))}>
              <Upload className="h-3.5 w-3.5" /> Export View
            </Button>
            {currentRole === 'Admin' && (
              <Button size="sm" className="gap-1.5 text-xs h-8" onClick={() => router.push('/admin/sites')}>
                <MapPin className="h-3.5 w-3.5" /> Add Site
              </Button>
            )}
          </div>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search sites, codes, locations..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>

          <select
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value as RiskLevel | '')}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">All Risk Levels</option>
            {RISK_OPTIONS.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
          </select>

          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">All Site Types</option>
            {SITE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <div className="ml-auto flex items-center gap-1">
            <Button
              variant={viewMode === 'card' ? 'secondary' : 'ghost'} size="icon"
              className="h-8 w-8" onClick={() => setViewMode('card')}
              title="Card view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'} size="icon"
              className="h-8 w-8" onClick={() => setViewMode('table')}
              title="Table view"
            >
              <List className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Active filter chips */}
        {activeFilters.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
            {activeFilters.map(f => (
              <span key={f.label} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                {f.label}
                <button onClick={f.clear}><X className="h-3 w-3" /></button>
              </span>
            ))}
            <button
              onClick={() => { setRiskFilter(''); setTypeFilter(''); setSearch(''); }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear all
            </button>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{filtered.length} site{filtered.length !== 1 ? 's' : ''}</p>

        {/* Card View */}
        {viewMode === 'card' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(site => (
              <div key={site.id} className="bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-all duration-150 overflow-hidden group">
                {/* Card header */}
                <div className="p-4 border-b border-border">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-muted-foreground">{site.siteCode}</span>
                        <RiskBadge level={site.overallRiskLevel} />
                      </div>
                      <h3 className="font-semibold text-sm text-foreground leading-snug">{site.name}</h3>
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {site.location}
                      </div>
                    </div>
                    <div className="shrink-0">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                        {site.siteType}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-4 divide-x divide-border">
                  {[
                    { icon: <ShieldAlert className="h-3 w-3" />, value: site.openPSIGapCount, label: 'PSI Gaps', urgent: site.openPSIGapCount > 3 },
                    { icon: <Wrench className="h-3 w-3" />, value: site.openCorrectiveActionCount, label: 'Actions', urgent: false },
                    { icon: <FileSearch className="h-3 w-3" />, value: site.linkedAuditFindingCount, label: 'Findings', urgent: false },
                    { icon: <Upload className="h-3 w-3" />, value: site.pendingEvidenceCount, label: 'Evidence', urgent: site.pendingEvidenceCount > 0 },
                  ].map(m => (
                    <div key={m.label} className="flex flex-col items-center py-3 gap-0.5">
                      <span className={cn('text-base font-bold', m.urgent ? 'text-red-600 dark:text-red-400' : 'text-foreground')}>
                        {m.value}
                      </span>
                      <span className="text-[9px] text-muted-foreground text-center leading-tight">{m.label}</span>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 flex items-center justify-between gap-2 bg-muted/30">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                    <User className="h-3 w-3 shrink-0" />
                    <span className="truncate">{site.responsibleManager}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground shrink-0">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(site.lastInspectionDate), 'MMM d')}
                  </div>
                </div>

                {/* Action */}
                <div className="px-4 pb-3 pt-2">
                  <Link href={`/sites/${site.id}`} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full h-7 text-xs gap-1.5')}>
                    View Site Details <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    {['Site', 'Type', 'Location', 'Risk', 'PSI Gaps', 'Actions', 'Findings', 'Evidence', 'Manager', ''].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(site => (
                    <tr key={site.id} className="border-b border-border hover:bg-muted/30 transition-colors group">
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-medium text-foreground">{site.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">{site.siteCode}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{site.siteType}</td>
                      <td className="px-4 py-3 text-muted-foreground">{site.location}</td>
                      <td className="px-4 py-3"><RiskBadge level={site.overallRiskLevel} /></td>
                      <td className="px-4 py-3">
                        <span className={cn('font-semibold', site.openPSIGapCount > 3 ? 'text-red-600' : 'text-foreground')}>
                          {site.openPSIGapCount}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-foreground">{site.openCorrectiveActionCount}</td>
                      <td className="px-4 py-3 text-foreground">{site.linkedAuditFindingCount}</td>
                      <td className="px-4 py-3">
                        <span className={site.pendingEvidenceCount > 0 ? 'text-amber-600 font-medium' : 'text-muted-foreground'}>
                          {site.pendingEvidenceCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <UserAvatar name={site.responsibleManager} size="xs" />
                          <span className="text-muted-foreground">{site.responsibleManager.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/sites/${site.id}`} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-7 text-xs gap-1 opacity-0 group-hover:opacity-100')}>
                          View <ChevronRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <Building2 className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="font-medium text-foreground mb-1">No sites found</p>
            <p className="text-sm text-muted-foreground mb-4">Try adjusting your search or filters</p>
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setRiskFilter(''); setTypeFilter(''); }}>
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
