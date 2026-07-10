'use client';

import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { MetricCard } from '@/components/shared/MetricCard';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { RiskBadge, StatusBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  ShieldAlert, Wrench, Clock, Upload, ClipboardList, AlertTriangle,
  FileSearch, CheckCircle2, Plus, TrendingUp, ArrowRight, Eye,
  AlertOctagon, MapPin,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { format, differenceInDays } from 'date-fns';
import Link from 'next/link';

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981'];
const STATUS_COLORS: Record<string, string> = {
  'Open': '#64748b', 'Assigned': '#3b82f6', 'In Progress': '#06b6d4',
  'Evidence Pending': '#8b5cf6', 'Under Review': '#6366f1', 'Overdue': '#ef4444', 'Closed': '#10b981',
};

export default function DashboardPage() {
  const router = useRouter();
  const { psiGaps, correctiveActions, evidence, auditFindings, activityFeed, sites, currentUser, currentRole } = useAppStore();

  const openGaps = psiGaps.filter(g => g.closeoutStatus === 'Open');
  const highRiskGaps = openGaps.filter(g => g.riskLevel === 'high' || g.riskLevel === 'critical');
  const overdueActions = correctiveActions.filter(a => a.status === 'Overdue');
  const pendingEvidence = evidence.filter(e => e.reviewStatus === 'Pending Review');
  const underReview = psiGaps.filter(g => g.status === 'Under Review');
  const now = new Date();
  const closedThisMonth = psiGaps.filter(g => g.closeoutStatus === 'Closed' && g.closedDate && new Date(g.closedDate).getMonth() === now.getMonth() && new Date(g.closedDate).getFullYear() === now.getFullYear()).length;
  const dueThisWeek = correctiveActions.filter(a => a.status !== 'Complete' && a.status !== 'Overdue' && (() => {
    const days = differenceInDays(new Date(a.dueDate), now);
    return days >= 0 && days <= 7;
  })());
  const linkedFindings = auditFindings.filter(f => Boolean(f.linkedPSIGapId));

  // Chart data
  const statusData = [
    { name: 'Open', value: openGaps.filter(g => g.status === 'Open').length },
    { name: 'Assigned', value: openGaps.filter(g => g.status === 'Assigned').length },
    { name: 'In Progress', value: openGaps.filter(g => g.status === 'In Progress').length },
    { name: 'Ev. Pending', value: openGaps.filter(g => g.status === 'Evidence Pending').length },
    { name: 'Under Review', value: openGaps.filter(g => g.status === 'Under Review').length },
    { name: 'Overdue', value: openGaps.filter(g => g.status === 'Overdue').length },
  ].filter(d => d.value > 0);

  const riskData = [
    { name: 'Critical', value: openGaps.filter(g => g.riskLevel === 'critical').length, color: '#ef4444' },
    { name: 'High', value: openGaps.filter(g => g.riskLevel === 'high').length, color: '#f97316' },
    { name: 'Medium', value: openGaps.filter(g => g.riskLevel === 'medium').length, color: '#f59e0b' },
    { name: 'Low', value: openGaps.filter(g => g.riskLevel === 'low').length, color: '#10b981' },
  ].filter(d => d.value > 0);

  const siteExposure = sites.map(s => ({
    name: s.siteCode, site: s,
    openGaps: openGaps.filter(g => g.siteId === s.id).length,
    overdue: correctiveActions.filter(a => a.linkedSiteId === s.id && a.status === 'Overdue').length,
    evidence: pendingEvidence.filter(e => openGaps.some(g => g.siteId === s.id && g.id === e.linkedPSIGapId)).length,
  }));

  const highPriorityItems = psiGaps
    .filter(g => (g.riskLevel === 'high' || g.riskLevel === 'critical') && g.closeoutStatus === 'Open')
    .slice(0, 8);

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard' }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        {/* Page header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold text-foreground">Compliance Overview</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track open PSI gaps, corrective actions, evidence reviews, and closeout activity across all operating sites.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => router.push('/evidence/upload')} className="gap-1.5 text-xs h-8">
              <Upload className="h-3.5 w-3.5" /> Upload Evidence
            </Button>
            <Button size="sm" onClick={() => router.push('/psi-gaps/new')} className="gap-1.5 text-xs h-8">
              <Plus className="h-3.5 w-3.5" /> Add PSI Gap
            </Button>
          </div>
        </div>

        {/* Metric cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard
            title="Open PSI Gaps" value={openGaps.length}
            icon={<ShieldAlert className="h-4 w-4" />}
            detail={`${highRiskGaps.length} high or critical risk`}
            trend={{ direction: 'up', value: '+3', label: ' vs last week' }}
            variant="default" onClick={() => router.push('/psi-gaps')}
          />
          <MetricCard
            title="High-Risk Gaps" value={highRiskGaps.length}
            icon={<AlertOctagon className="h-4 w-4" />}
            detail="Require priority attention"
            trend={{ direction: 'up', value: '+1', label: ' this week' }}
            variant="critical" onClick={() => router.push('/psi-gaps?priority=high')}
          />
          <MetricCard
            title="Overdue Actions" value={overdueActions.length}
            icon={<AlertTriangle className="h-4 w-4" />}
            detail="Corrective actions past due"
            trend={{ direction: 'up', value: '+2', label: ' this week' }}
            variant="critical" onClick={() => router.push('/corrective-actions?status=Overdue')}
          />
          <MetricCard
            title="Pending Evidence" value={pendingEvidence.length}
            icon={<Upload className="h-4 w-4" />}
            detail="Awaiting upload or review"
            trend={{ direction: 'flat', value: 'No change' }}
            variant="warning" onClick={() => router.push('/evidence')}
          />
          <MetricCard
            title="Linked Findings" value={linkedFindings.length}
            icon={<ClipboardList className="h-4 w-4" />}
            detail="Audit findings linked to gaps"
            trend={{ direction: 'flat', value: 'Stable' }}
            variant="default" onClick={() => router.push('/audit-findings')}
          />
          <MetricCard
            title="Due This Week" value={dueThisWeek.length}
            icon={<Clock className="h-4 w-4" />}
            detail="Corrective actions with upcoming deadlines"
            trend={{ direction: 'up', value: 'Urgent', label: '' }}
            variant="warning" onClick={() => router.push('/corrective-actions?due=week')}
          />
          <MetricCard
            title="Under Review" value={underReview.length}
            icon={<FileSearch className="h-4 w-4" />}
            detail="Evidence under reviewer assessment"
            trend={{ direction: 'flat', value: 'No change' }}
            variant="info" onClick={() => router.push('/psi-gaps?status=Under+Review')}
          />
          <MetricCard
            title="Closed This Month" value={closedThisMonth}
            icon={<CheckCircle2 className="h-4 w-4" />}
            detail="PSI gaps fully resolved"
            trend={{ direction: 'down', value: '+3', label: ' vs last month' }}
            variant="success" onClick={() => router.push('/closeout-trail')}
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Status chart */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Compliance Workload by Status</CardTitle>
              <CardDescription className="text-xs">Distribution of open PSI gaps across workflow stages. Click a bar to filter.</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={statusData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <RechartsTooltip
                    contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }}
                  />
                  <Bar
                    dataKey="value" radius={[3, 3, 0, 0]} cursor="pointer"
                    onClick={(d: { name?: string }) => router.push(`/psi-gaps?status=${encodeURIComponent(d.name ?? '')}`)}
                  >
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Risk distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Risk Distribution</CardTitle>
              <CardDescription className="text-xs">Open PSI gaps by risk level</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={riskData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                    dataKey="value" cursor="pointer"
                    onClick={(d: { name?: string }) => router.push(`/psi-gaps?risk=${(d.name ?? '').toLowerCase()}`)}
                  >
                    {riskData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Bottom section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* High-priority items */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">High-Priority Compliance Items</CardTitle>
                  <CardDescription className="text-xs mt-0.5">High and critical risk PSI gaps requiring immediate attention</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => router.push('/psi-gaps')} className="h-7 text-xs gap-1">
                  View all <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Gap ID</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Issue</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium hidden md:table-cell">Site</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Risk</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium hidden lg:table-cell">Owner</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Due</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Status</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {highPriorityItems.map(gap => {
                      const site = sites.find(s => s.id === gap.siteId);
                      const daysLeft = differenceInDays(new Date(gap.dueDate), new Date());
                      const isOverdue = daysLeft < 0;
                      return (
                        <tr key={gap.id} className="border-b border-border hover:bg-muted/30 transition-colors group">
                          <td className="px-4 py-2.5">
                            <Link href={`/psi-gaps/${gap.id}`} className="font-mono text-primary hover:underline font-medium">
                              {gap.id}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 max-w-[200px]">
                            <Link href={`/psi-gaps/${gap.id}`} className="hover:underline text-foreground line-clamp-1">
                              {gap.title}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground hidden md:table-cell">{site?.siteCode}</td>
                          <td className="px-4 py-2.5"><RiskBadge level={gap.riskLevel} /></td>
                          <td className="px-4 py-2.5 hidden lg:table-cell">
                            <div className="flex items-center gap-1.5">
                              <UserAvatar name={gap.owner} size="xs" />
                              <span className="text-muted-foreground">{gap.owner.split(' ')[0]}</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className={isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted-foreground'}>
                              {isOverdue ? `${Math.abs(daysLeft)}d over` : `${daysLeft}d`}
                            </span>
                          </td>
                          <td className="px-4 py-2.5"><StatusBadge status={gap.status} /></td>
                          <td className="px-4 py-2.5">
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
            </CardContent>
          </Card>

          {/* Right column */}
          <div className="space-y-4">
            {/* Site exposure */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Site Exposure</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => router.push('/sites')} className="h-6 text-xs gap-1 p-1">
                    View all <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-0">
                {siteExposure.map(({ site, openGaps: siteOpenGaps }) => (
                  <Link key={site.id} href={`/sites/${site.id}`}
                    className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors group">
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{site.siteCode}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{site.siteType}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{siteOpenGaps} gaps</span>
                      <RiskBadge level={site.overallRiskLevel} showIcon={false} />
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>

            {/* Recent activity */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => router.push('/admin/activity')} className="h-6 text-xs p-1">
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ActivityTimeline events={activityFeed} maxItems={6} compact />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Log PSI Gap', icon: <ShieldAlert className="h-3.5 w-3.5" />, href: '/psi-gaps/new' },
                { label: 'Add Field Note', icon: <ClipboardList className="h-3.5 w-3.5" />, href: '/field-notes#new' },
                { label: 'Create Corrective Action', icon: <Wrench className="h-3.5 w-3.5" />, href: '/corrective-actions/new' },
                { label: 'Upload Evidence', icon: <Upload className="h-3.5 w-3.5" />, href: '/evidence/upload' },
                { label: 'Review Pending Evidence', icon: <FileSearch className="h-3.5 w-3.5" />, href: '/evidence' },
                { label: 'View Overdue Actions', icon: <AlertTriangle className="h-3.5 w-3.5" />, href: '/corrective-actions?status=Overdue' },
              ].map(action => (
                <Button key={action.label} variant="outline" size="sm" className="gap-1.5 text-xs h-8"
                  onClick={() => router.push(action.href)}>
                  {action.icon}{action.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
