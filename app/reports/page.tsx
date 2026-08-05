'use client';

import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge } from '@/components/shared/Badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  BarChart3, Download, TrendingUp, ShieldAlert, Wrench,
  FileCheck, AlertOctagon, CheckCircle2, Clock, Calendar,
  MapPin, FileText,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts';
import { differenceInDays, subDays, format, startOfMonth, eachMonthOfInterval, subMonths } from 'date-fns';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { isCorrectiveActionOverdue } from '@/lib/workflow';

const CATEGORY_COLORS = ['#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#f97316', '#ef4444', '#8b5cf6'];

export default function ReportsPage() {
  const { psiGaps, correctiveActions, evidence, sites, auditFindings, fieldNotes } = useAppStore();
  const [reportRange, setReportRange] = useState<'30' | '60' | '90' | '180'>('90');

  const now = new Date();
  const rangeStart = subDays(now, parseInt(reportRange));

  // ─── Computed metrics ─────────────────────────────────────────────────────────
  const openGaps = psiGaps.filter(g => g.closeoutStatus === 'Open');
  const closedGaps = psiGaps.filter(g => g.closeoutStatus === 'Closed');

  const categoryData = useMemo(() => {
    const counts: Record<string, { open: number; closed: number }> = {};
    psiGaps.forEach(g => {
      if (!counts[g.requirementCategory]) counts[g.requirementCategory] = { open: 0, closed: 0 };
      if (g.closeoutStatus === 'Open') counts[g.requirementCategory].open++;
      else counts[g.requirementCategory].closed++;
    });
    return Object.entries(counts).map(([name, v]) => ({ name: name.replace('Process Safety Information', 'PSI').replace('Mechanical Integrity', 'Mech. Int.').replace('Operating Procedures', 'Op. Proc.'), ...v }));
  }, [psiGaps]);

  const riskData = useMemo(() => [
    { name: 'Critical', value: openGaps.filter(g => g.riskLevel === 'critical').length, color: '#ef4444' },
    { name: 'High', value: openGaps.filter(g => g.riskLevel === 'high').length, color: '#f97316' },
    { name: 'Medium', value: openGaps.filter(g => g.riskLevel === 'medium').length, color: '#f59e0b' },
    { name: 'Low', value: openGaps.filter(g => g.riskLevel === 'low').length, color: '#10b981' },
  ].filter(d => d.value > 0), [openGaps]);

  const siteData = useMemo(() => sites.map(s => ({
    name: s.siteCode,
    gaps: openGaps.filter(g => g.siteId === s.id).length,
    actions: correctiveActions.filter(a => a.linkedSiteId === s.id && a.status !== 'Complete').length,
    evidence: evidence.filter(e => e.reviewStatus === 'Pending Review' && openGaps.some(g => g.siteId === s.id && g.id === e.linkedPSIGapId)).length,
  })), [sites, openGaps, correctiveActions, evidence]);

  const monthlyTrend = useMemo(() => {
    const months = eachMonthOfInterval({ start: subMonths(now, 5), end: now });
    return months.map(m => {
      const monthStr = format(m, 'MMM');
      const closed = closedGaps.filter(g => {
        if (!g.closedDate) return false;
        return format(new Date(g.closedDate), 'MMM yyyy') === format(m, 'MMM yyyy');
      }).length;
      const opened = psiGaps.filter(g => {
        return format(new Date(g.dateIdentified), 'MMM yyyy') === format(m, 'MMM yyyy');
      }).length;
      return { month: monthStr, opened, closed };
    });
  }, [psiGaps, closedGaps]);

  const actionStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    correctiveActions.forEach(a => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [correctiveActions]);

  const evidenceData = useMemo(() => ({
    approved: evidence.filter(e => e.reviewStatus === 'Approved').length,
    pending: evidence.filter(e => e.reviewStatus === 'Pending Review').length,
    rejected: evidence.filter(e => e.reviewStatus === 'Rejected').length,
    missing: openGaps.reduce((sum, g) => sum + Math.max(0, g.requiredEvidenceTypes.length - g.uploadedEvidenceIds.length), 0),
  }), [evidence, openGaps]);

  const radarData = useMemo(() => sites.slice(0, 4).map(s => ({
    site: s.siteCode,
    'Open Gaps': openGaps.filter(g => g.siteId === s.id).length,
    'Overdue Actions': correctiveActions.filter(a => isCorrectiveActionOverdue(a) && a.linkedSiteId === s.id).length,
    'Pending Evidence': evidence.filter(e => e.reviewStatus === 'Pending Review' && openGaps.some(g => g.siteId === s.id && g.id === e.linkedPSIGapId)).length,
    'Audit Findings': auditFindings.filter(f => f.siteId === s.id).length,
  })), [sites, correctiveActions, evidence, openGaps, auditFindings]);

  const overdueCount = correctiveActions.filter(isCorrectiveActionOverdue).length;
  const evidenceApprovalRate = evidence.length > 0 ? Math.round((evidence.filter(e => e.reviewStatus === 'Approved').length / evidence.length) * 100) : 0;
  const closureRate = psiGaps.length > 0 ? Math.round((closedGaps.length / psiGaps.length) * 100) : 0;

  return (
    <AppShell breadcrumbs={[{ label: 'Reports' }]}>
      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Compliance Reports</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Aggregate views of compliance performance — gap trends, risk distributions, evidence status, and site exposure.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-border rounded-lg overflow-hidden text-xs">
              {(['30', '60', '90', '180'] as const).map(r => (
                <button key={r} onClick={() => setReportRange(r)}
                  className={cn('px-3 py-1.5 font-medium transition-colors',
                    reportRange === r ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted')}>
                  {r}d
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('compliance-report', psiGaps.map(g => ({ ID: g.id, Title: g.title, Site: sites.find(s => s.id === g.siteId)?.siteCode, Risk: g.riskLevel, Owner: g.owner, Due: g.dueDate, Status: g.status, Closeout: g.closeoutStatus, ClosedDate: g.closedDate || '' })))}>
              <Download className="h-3.5 w-3.5" /> Export Report
            </Button>
          </div>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Open PSI Gaps', value: openGaps.length, sub: `${riskData.filter(r => r.name === 'Critical' || r.name === 'High').reduce((s, r) => s + r.value, 0)} high/critical`, icon: <ShieldAlert className="h-4 w-4" />, color: 'text-indigo-600' },
            { label: 'Overdue Actions', value: overdueCount, sub: 'Past due date', icon: <AlertOctagon className="h-4 w-4" />, color: 'text-red-600' },
            { label: 'Evidence Approval Rate', value: `${evidenceApprovalRate}%`, sub: `${evidenceData.approved} of ${evidence.length} approved`, icon: <FileCheck className="h-4 w-4" />, color: 'text-emerald-600' },
            { label: 'Gap Closure Rate', value: `${closureRate}%`, sub: `${closedGaps.length} of ${psiGaps.length} closed`, icon: <CheckCircle2 className="h-4 w-4" />, color: 'text-teal-600' },
          ].map(m => (
            <Card key={m.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <span className={cn('p-1 rounded', m.color, 'bg-current/10')}>{m.icon}</span>
                </div>
                <p className={cn('text-2xl font-bold', m.color)}>{m.value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{m.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Gap trend */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Gap Opened vs Closed — Monthly Trend</CardTitle>
              <CardDescription className="text-xs">6-month comparison of new gaps identified vs gaps successfully closed</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={monthlyTrend} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="opened" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} name="Opened" />
                  <Line type="monotone" dataKey="closed" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Closed" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Risk distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Open Gaps by Risk Level</CardTitle>
              <CardDescription className="text-xs">Current risk profile of all open PSI gaps</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={riskData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value">
                    {riskData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Charts row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Category breakdown */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Gaps by Requirement Category</CardTitle>
              <CardDescription className="text-xs">Open and closed gaps stacked by category</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={categoryData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="open" stackId="a" fill="#ef4444" name="Open" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="closed" stackId="a" fill="#10b981" name="Closed" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Site exposure */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Site Exposure Breakdown</CardTitle>
              <CardDescription className="text-xs">Open gaps, overdue actions, and pending evidence per site</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={siteData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="gaps" fill="#6366f1" name="Open Gaps" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="actions" fill="#f97316" name="Open Actions" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="evidence" fill="#f59e0b" name="Pending Evidence" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Evidence & actions row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Evidence summary */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Evidence Status Summary</CardTitle>
              <CardDescription className="text-xs">Review status distribution across all evidence files</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { label: 'Approved', value: evidenceData.approved, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950' },
                  { label: 'Pending Review', value: evidenceData.pending, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950' },
                  { label: 'Rejected', value: evidenceData.rejected, color: 'text-red-600 bg-red-50 dark:bg-red-950' },
                  { label: 'Still Missing', value: evidenceData.missing, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800' },
                ].map(m => (
                  <div key={m.label} className={cn('rounded-lg p-3', m.color)}>
                    <p className="text-xl font-bold">{m.value}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">{m.label}</p>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={[
                  { name: 'Evidence', approved: evidenceData.approved, pending: evidenceData.pending, rejected: evidenceData.rejected, missing: evidenceData.missing },
                ]} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="approved" fill="#10b981" name="Approved" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="pending" fill="#f59e0b" name="Pending" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="rejected" fill="#ef4444" name="Rejected" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="missing" fill="#94a3b8" name="Missing" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Corrective action status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Corrective Action Status Distribution</CardTitle>
              <CardDescription className="text-xs">Current workflow distribution of all corrective actions</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={actionStatusData} layout="vertical" margin={{ top: 5, right: 40, bottom: 5, left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} width={80} />
                  <RechartsTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)' }} />
                  <Bar dataKey="value" radius={[0, 3, 3, 0]} name="Actions">
                    {actionStatusData.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card><CardHeader><CardTitle className="text-sm">Owner Responsibility Report</CardTitle></CardHeader><CardContent className="space-y-2">{Array.from(new Set([...openGaps.map(g=>g.owner),...correctiveActions.map(a=>a.owner)])).map(owner=><div key={owner} className="flex justify-between text-xs border-b pb-2"><span>{owner}</span><span className="font-medium">{openGaps.filter(g=>g.owner===owner).length} gaps · {correctiveActions.filter(a=>a.owner===owner&&a.status!=='Complete').length} actions</span></div>)}</CardContent></Card>
          <Card><CardHeader><CardTitle className="text-sm">Linked Audit Actions</CardTitle></CardHeader><CardContent className="space-y-2">{auditFindings.map(f=><div key={f.id} className="text-xs border-b pb-2"><p className="font-medium">{f.id} · {f.title}</p><p className="text-muted-foreground mt-0.5">{f.linkedCorrectiveActionId ? `Action ${f.linkedCorrectiveActionId}` : 'Corrective action not yet linked'}</p></div>)}</CardContent></Card>
          <Card><CardHeader><CardTitle className="text-sm">Closeout History</CardTitle></CardHeader><CardContent className="space-y-2">{closedGaps.length?closedGaps.map(g=><div key={g.id} className="text-xs border-b pb-2"><p className="font-medium">{g.id} · {g.title}</p><p className="text-muted-foreground mt-0.5">Closed {g.closedDate ? format(new Date(g.closedDate),'MMM d, yyyy') : 'date unavailable'} by {g.closedBy || 'reviewer'}</p></div>):<p className="text-xs text-muted-foreground">No closeouts in this range.</p>}</CardContent></Card>
        </div>
      </div>
    </AppShell>
  );
}
