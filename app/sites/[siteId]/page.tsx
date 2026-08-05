'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge, StatusBadge, CAStatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { Button, buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  MapPin, Calendar, User, ShieldAlert, Wrench, FileSearch,
  Upload, ChevronRight, Building2, AlertTriangle, Package,
  Info, CheckCircle2, Clock
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Asset, CorrectiveAction, PSIGap } from '@/lib/types';
import { hasCapability } from '@/lib/permissions';

function AssetDrawer({
  asset,
  linkedGaps,
  linkedActions,
  open,
  onClose,
}: {
  asset: Asset | null;
  linkedGaps: PSIGap[];
  linkedActions: CorrectiveAction[];
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  if (!asset) return null;

  const openLinkedGaps = linkedGaps.filter(gap => gap.closeoutStatus === 'Open');
  const activeLinkedActions = linkedActions.filter(action => action.status !== 'Complete');
  const primaryGap = openLinkedGaps[0];
  const primaryAction = activeLinkedActions[0];

  function goToRecord(path: string) {
    onClose();
    router.push(path);
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-lg max-h-[calc(100vh-3.5rem)] overflow-y-auto p-4">
        <SheetHeader className="pb-4">
          <SheetTitle className="text-base">{asset.name}</SheetTitle>
          <SheetDescription className="text-xs">{asset.code} · {asset.assetType}</SheetDescription>
        </SheetHeader>

        <div className="space-y-4">
          {/* Key details */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Risk Level', value: <RiskBadge level={asset.riskLevel} /> },
              { label: 'Status', value: asset.operationalStatus },
              { label: 'Equipment System', value: asset.equipmentSystem },
              { label: 'Manufacturer', value: asset.manufacturer || '—' },
              { label: 'Open PSI Gaps', value: <span className={openLinkedGaps.length > 0 ? 'text-red-600 font-bold' : ''}>{openLinkedGaps.length}</span> },
              { label: 'Linked Actions', value: activeLinkedActions.length },
              { label: 'Last Verification', value: format(new Date(asset.lastVerificationDate), 'MMM d, yyyy') },
              { label: 'Asset Code', value: <span className="font-mono text-xs">{asset.code}</span> },
            ].map(row => (
              <div key={row.label} className="space-y-0.5">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{row.label}</p>
                <div className="text-xs font-medium text-foreground">{row.value}</div>
              </div>
            ))}
          </div>

          {/* Compliance summary */}
          {openLinkedGaps.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 dark:bg-red-950 dark:border-red-800">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400 text-xs font-medium mb-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                {openLinkedGaps.length} open PSI gap{openLinkedGaps.length !== 1 ? 's' : ''} require attention
              </div>
              <p className="text-[11px] text-red-600 dark:text-red-400">
                Review and resolve all linked PSI gaps before this asset can be fully cleared.
              </p>
            </div>
          )}

          <Button
            className="w-full text-xs h-8 gap-1.5"
            disabled={!primaryGap}
            onClick={() => primaryGap && goToRecord(`/psi-gaps/${primaryGap.id}`)}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {primaryGap ? `View ${primaryGap.id}` : 'No Linked PSI Gaps'}
          </Button>
          {openLinkedGaps.length > 1 && (
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Linked PSI Gaps</p>
              {openLinkedGaps.map(gap => (
                <button
                  key={gap.id}
                  type="button"
                  onClick={() => goToRecord(`/psi-gaps/${gap.id}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <span className="font-mono text-primary">{gap.id}</span>
                  <StatusBadge status={gap.status} />
                </button>
              ))}
            </div>
          )}

          <Button
            variant="outline"
            className="w-full text-xs h-8 gap-1.5"
            disabled={!primaryAction}
            onClick={() => primaryAction && goToRecord(`/corrective-actions?action=${primaryAction.id}`)}
          >
            <Wrench className="h-3.5 w-3.5" />
            {primaryAction ? `View ${primaryAction.id}` : 'No Linked Actions'}
          </Button>
          {activeLinkedActions.length > 1 && (
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Linked Actions</p>
              {activeLinkedActions.map(action => (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => goToRecord(`/corrective-actions?action=${action.id}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <span className="font-mono text-primary">{action.id}</span>
                  <CAStatusBadge status={action.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function SiteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { sites, psiGaps, correctiveActions, auditFindings, evidence, activityFeed, currentRole, currentUser } = useAppStore();
  const canCreateGap = hasCapability(currentRole, 'createPSIGap');

  const siteId = params.siteId as string;
  const site = sites.find(s => s.id === siteId && (currentRole === 'Admin' || currentUser.assignedSites.includes(s.id)));

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!site) {
    return (
      <AppShell breadcrumbs={[{ label: 'Sites & Assets', href: '/sites' }, { label: 'Not Found' }]}>
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <Building2 className="h-12 w-12 text-muted-foreground/30" />
          <p className="font-medium text-foreground">Site not found</p>
          <Button variant="outline" size="sm" onClick={() => router.push('/sites')}>Back to Sites</Button>
        </div>
      </AppShell>
    );
  }

  const siteGaps = psiGaps.filter(g => g.siteId === siteId);
  const siteActions = correctiveActions.filter(a => a.linkedSiteId === siteId);
  const openSiteGaps = siteGaps.filter(g => g.closeoutStatus === 'Open');
  const openSiteActions = siteActions.filter(a => a.status !== 'Complete');
  const siteFindings = auditFindings.filter(f => f.siteId === siteId);
  const sitePendingEvidence = evidence.filter(e => e.reviewStatus === 'Pending Review' && siteGaps.some(g => g.id === e.linkedPSIGapId));
  const siteActivity = activityFeed.filter(e => siteGaps.some(g => g.id === e.recordId) || siteActions.some(a => a.id === e.recordId)).slice(0, 12);

  return (
    <AppShell breadcrumbs={[{ label: 'Sites & Assets', href: '/sites' }, { label: site.name }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        {/* Page header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-muted-foreground">{site.siteCode}</span>
              <RiskBadge level={site.overallRiskLevel} />
              <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">{site.operationalStatus}</span>
            </div>
            <h1 className="text-xl font-bold">{site.name}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{site.location}</span>
              <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{site.siteType}</span>
              <span className="flex items-center gap-1"><User className="h-3 w-3" />{site.responsibleManager}</span>
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Inspected {format(new Date(site.lastInspectionDate), 'MMM d, yyyy')}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canCreateGap && <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push(`/psi-gaps/new?site=${siteId}`)}>
              <ShieldAlert className="h-3.5 w-3.5" /> Add PSI Gap
            </Button>}
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push(`/psi-gaps?site=${siteId}`)}>
              View All Gaps
            </Button>
          </div>
        </div>

        {/* Summary metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Open PSI Gaps', value: openSiteGaps.length, icon: <ShieldAlert className="h-4 w-4" />, urgent: openSiteGaps.length > 3, href: `/psi-gaps?site=${siteId}` },
            { label: 'Corrective Actions', value: openSiteActions.length, icon: <Wrench className="h-4 w-4" />, urgent: false, href: `/corrective-actions?site=${siteId}` },
            { label: 'Audit Findings', value: siteFindings.length, icon: <FileSearch className="h-4 w-4" />, urgent: false, href: `/audit-findings?site=${siteId}` },
            { label: 'Evidence Pending', value: sitePendingEvidence.length, icon: <Upload className="h-4 w-4" />, urgent: sitePendingEvidence.length > 0, href: '/evidence' },
          ].map(m => (
            <button key={m.label} onClick={() => router.push(m.href)}
              className="bg-card border border-border rounded-xl p-4 text-left hover:shadow-md transition-all duration-150 hover:-translate-y-0.5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground font-medium">{m.label}</p>
                <div className={cn('p-1.5 rounded-lg', m.urgent ? 'bg-red-50 text-red-600' : 'bg-muted text-muted-foreground')}>
                  {m.icon}
                </div>
              </div>
              <p className={cn('text-2xl font-bold', m.urgent ? 'text-red-600 dark:text-red-400' : 'text-foreground')}>{m.value}</p>
            </button>
          ))}
        </div>

        <Tabs defaultValue="assets">
          <TabsList className="h-8">
            <TabsTrigger value="assets" className="text-xs h-7">Assets ({site.assets.length})</TabsTrigger>
            <TabsTrigger value="psi-gaps" className="text-xs h-7">PSI Gaps ({siteGaps.length})</TabsTrigger>
            <TabsTrigger value="actions" className="text-xs h-7">Corrective Actions ({siteActions.length})</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs h-7">Activity</TabsTrigger>
          </TabsList>

          {/* Assets tab */}
          <TabsContent value="assets" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {site.assets.map(asset => {
                const openGapCount = siteGaps.filter(gap => gap.assetId === asset.id && gap.closeoutStatus === 'Open').length;
                const activeActionCount = siteActions.filter(action => action.linkedAssetId === asset.id && action.status !== 'Complete').length;

                return (
                <button key={asset.id} onClick={() => { setSelectedAsset(asset); setDrawerOpen(true); }}
                  className="bg-card border border-border rounded-xl p-4 text-left hover:shadow-md hover:border-primary/30 transition-all duration-150 group">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-[10px] text-muted-foreground">{asset.code}</span>
                        <RiskBadge level={asset.riskLevel} />
                      </div>
                      <p className="font-semibold text-sm text-foreground">{asset.name}</p>
                      <p className="text-xs text-muted-foreground">{asset.assetType} · {asset.equipmentSystem}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className={cn('flex items-center gap-1', openGapCount > 0 ? 'text-red-600 font-medium' : 'text-muted-foreground')}>
                      <ShieldAlert className="h-3 w-3" /> {openGapCount} gaps
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Wrench className="h-3 w-3" /> {activeActionCount} actions
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground ml-auto">
                      <Calendar className="h-3 w-3" /> {format(new Date(asset.lastVerificationDate), 'MMM d')}
                    </span>
                  </div>
                </button>
                );
              })}
            </div>
          </TabsContent>

          {/* PSI Gaps tab */}
          <TabsContent value="psi-gaps" className="mt-4">
            {siteGaps.length === 0 ? (
              <div className="text-center py-12 bg-card border border-border rounded-xl">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                <p className="font-medium">No open PSI gaps</p>
                <p className="text-sm text-muted-foreground mt-1">This site has no active PSI gaps.</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      {['Gap ID', 'Title', 'Asset', 'Risk', 'Due Date', 'Status', ''].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {siteGaps.map(gap => {
                      const asset = site.assets.find(a => a.id === gap.assetId);
                      const days = differenceInDays(new Date(gap.dueDate), new Date());
                      return (
                        <tr key={gap.id} className="border-b border-border hover:bg-muted/30 transition-colors group">
                          <td className="px-4 py-3">
                            <Link href={`/psi-gaps/${gap.id}`} className="font-mono text-primary hover:underline">{gap.id}</Link>
                          </td>
                          <td className="px-4 py-3">
                            <Link href={`/psi-gaps/${gap.id}`} className="hover:underline text-foreground">{gap.title}</Link>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{asset?.code || '—'}</td>
                          <td className="px-4 py-3"><RiskBadge level={gap.riskLevel} /></td>
                          <td className="px-4 py-3">
                            <span className={days < 0 ? 'text-red-600 font-medium' : days < 7 ? 'text-amber-600' : 'text-muted-foreground'}>
                              {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
                            </span>
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={gap.status} /></td>
                          <td className="px-4 py-3">
                            <Link href={`/psi-gaps/${gap.id}`} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-6 text-xs opacity-0 group-hover:opacity-100')}>
                              View
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Corrective Actions tab */}
          <TabsContent value="actions" className="mt-4">
            {siteActions.length === 0 ? (
              <div className="text-center py-12 bg-card border border-border rounded-xl">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                <p className="font-medium">No corrective actions</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      {['Action ID', 'Title', 'Owner', 'Due Date', 'Progress', 'Status', ''].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {siteActions.map(action => (
                      <tr key={action.id} className="border-b border-border hover:bg-muted/30 transition-colors group">
                        <td className="px-4 py-3">
                          <Link href={`/corrective-actions?action=${action.id}`} className="font-mono text-primary hover:underline">{action.id}</Link>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/corrective-actions?action=${action.id}`} className="hover:underline text-foreground">{action.title}</Link>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <UserAvatar name={action.owner} size="xs" />
                            <span className="text-muted-foreground">{action.owner.split(' ')[0]}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{format(new Date(action.dueDate), 'MMM d')}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${action.percentComplete}%` }} />
                            </div>
                            <span className="text-muted-foreground">{action.percentComplete}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3"><CAStatusBadge status={action.status} /></td>
                        <td className="px-4 py-3">
                          <Link href={`/corrective-actions?action=${action.id}`} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-6 text-xs opacity-0 group-hover:opacity-100')}>
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Activity tab */}
          <TabsContent value="activity" className="mt-4">
            <div className="bg-card border border-border rounded-xl p-4">
              <ActivityTimeline events={siteActivity} maxItems={15} showDate />
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AssetDrawer
        asset={selectedAsset}
        linkedGaps={selectedAsset ? psiGaps.filter(gap => gap.assetId === selectedAsset.id) : []}
        linkedActions={selectedAsset ? correctiveActions.filter(action => action.linkedAssetId === selectedAsset.id) : []}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </AppShell>
  );
}
