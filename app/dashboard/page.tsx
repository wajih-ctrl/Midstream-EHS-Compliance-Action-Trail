'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { ROLE_WORKSPACES, roleDisplayName } from '@/lib/permissions';
import { AppShell } from '@/components/layout/AppShell';
import { MetricCard } from '@/components/shared/MetricCard';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertTriangle, ArrowRight, Building2, CheckCircle2, ClipboardList,
  FileCheck, FileSearch, FolderOpen, MapPin, Plus, Settings, ShieldAlert,
  Upload, UserCog, Users, Wrench,
} from 'lucide-react';
import type { UserRole } from '@/lib/types';
import { isCorrectiveActionOverdue } from '@/lib/workflow';

type MetricVariant = 'default' | 'critical' | 'warning' | 'success' | 'info';
type DashboardMetric = {
  title: string;
  value: number | string;
  detail: string;
  href: string;
  icon: React.ReactNode;
  variant?: MetricVariant;
};
type QueueItem = { id: string; title: string; meta: string; status: string; href: string };
type QuickAction = { label: string; href: string; icon: React.ReactNode; primary?: boolean };

const WORKFLOW: Array<{ role: UserRole; label: string }> = [
  { role: 'Field Supervisor', label: 'Reports' },
  { role: 'EHS Manager', label: 'Assigns' },
  { role: 'Operations Manager', label: 'Completes' },
  { role: 'Auditor / Reviewer', label: 'Reviews' },
  { role: 'Compliance Manager', label: 'Closes' },
];

export default function DashboardPage() {
  const router = useRouter();
  const {
    currentRole, currentUser, fieldNotes, psiGaps, correctiveActions, evidence,
    auditFindings, sites, users, activityFeed,
  } = useAppStore();
  const workspace = ROLE_WORKSPACES[currentRole];

  const myNotes = fieldNotes.filter(note => note.submittedBy === currentUser.name);
  const untriagedNotes = fieldNotes.filter(note => note.conversionStatus === 'None');
  const openGaps = psiGaps.filter(gap => gap.closeoutStatus === 'Open');
  const myActions = correctiveActions.filter(action => action.owner === currentUser.name);
  const activeActions = correctiveActions.filter(action => action.status !== 'Complete');
  const pendingAuditorEvidence = evidence.filter(item => item.reviewStatus === 'Pending Review' && !item.reviewRecommendation);
  const pendingComplianceEvidence = evidence.filter(item => item.reviewStatus === 'Pending Review' && Boolean(item.reviewRecommendation));
  const readyToClose = openGaps.filter(gap => gap.reviewStatus === 'Approved');
  const ehsNotes = untriagedNotes.filter(note => currentUser.assignedSites.includes(note.siteId));
  const ehsGaps = openGaps.filter(gap => currentUser.assignedSites.includes(gap.siteId));
  const ehsActions = activeActions.filter(action => currentUser.assignedSites.includes(action.linkedSiteId));

  let metrics: DashboardMetric[] = [];
  let queueTitle = '';
  let queueDescription = '';
  let queue: QueueItem[] = [];
  let quickActions: QuickAction[] = [];

  if (currentRole === 'Field Supervisor') {
    metrics = [
      { title: 'My Observations', value: myNotes.length, detail: 'Reports submitted by you', href: '/field-notes', icon: <ClipboardList className="h-4 w-4" /> },
      { title: 'High-Risk Reports', value: myNotes.filter(note => ['high', 'critical'].includes(note.riskFlag)).length, detail: 'High or critical risk flags', href: '/field-notes?risk=high', icon: <AlertTriangle className="h-4 w-4" />, variant: 'critical' },
      { title: 'Linked to Workflow', value: myNotes.filter(note => note.conversionStatus !== 'None').length, detail: 'Connected to a gap or action', href: '/field-notes', icon: <FileCheck className="h-4 w-4" />, variant: 'success' },
      { title: 'Awaiting Triage', value: myNotes.filter(note => note.conversionStatus === 'None').length, detail: 'Waiting for EHS review', href: '/field-notes', icon: <FileSearch className="h-4 w-4" />, variant: 'warning' },
    ];
    queueTitle = 'My Recent Field Reports';
    queueDescription = 'Your submitted observations and current workflow status.';
    queue = myNotes.slice(0, 6).map(note => ({
      id: note.id, title: note.observation, meta: sites.find(site => site.id === note.siteId)?.siteCode || 'Site',
      status: note.conversionStatus === 'None' ? 'Awaiting EHS review' : note.conversionStatus, href: `/field-notes?item=${note.id}`,
    }));
    quickActions = [{ label: 'Report Field Observation', href: '/field-notes#new', icon: <Plus className="h-4 w-4" />, primary: true }];
  } else if (currentRole === 'EHS Manager') {
    metrics = [
      { title: 'Awaiting Triage', value: ehsNotes.length, detail: 'Field reports needing review', href: '/field-notes', icon: <ClipboardList className="h-4 w-4" />, variant: 'warning' },
      { title: 'Open PSI Gaps', value: ehsGaps.length, detail: 'Active compliance gaps', href: '/psi-gaps', icon: <ShieldAlert className="h-4 w-4" /> },
      { title: 'Active Actions', value: ehsActions.length, detail: 'Assigned remediation work', href: '/corrective-actions', icon: <Wrench className="h-4 w-4" />, variant: 'info' },
      { title: 'Overdue Actions', value: ehsActions.filter(isCorrectiveActionOverdue).length, detail: 'Past their assigned deadline', href: '/corrective-actions?status=Overdue', icon: <AlertTriangle className="h-4 w-4" />, variant: 'critical' },
    ];
    queueTitle = 'Observations Requiring Assignment';
    queueDescription = 'Field reports that have not yet been linked to remediation work.';
    queue = ehsNotes.slice(0, 6).map(note => ({
      id: note.id, title: note.observation, meta: `${note.submittedBy} · ${sites.find(site => site.id === note.siteId)?.siteCode || 'Site'}`,
      status: `${note.riskFlag} risk`, href: `/field-notes?item=${note.id}`,
    }));
    quickActions = [
      { label: 'Create Corrective Action', href: '/corrective-actions/new', icon: <Wrench className="h-4 w-4" />, primary: true },
      { label: 'Create PSI Gap', href: '/psi-gaps/new', icon: <ShieldAlert className="h-4 w-4" /> },
      { label: 'Review Field Reports', href: '/field-notes', icon: <ClipboardList className="h-4 w-4" /> },
    ];
  } else if (currentRole === 'Operations Manager') {
    metrics = [
      { title: 'Assigned to Me', value: myActions.length, detail: 'Your corrective action queue', href: '/corrective-actions', icon: <Wrench className="h-4 w-4" /> },
      { title: 'In Progress', value: myActions.filter(action => action.status === 'In Progress').length, detail: 'Work currently underway', href: '/corrective-actions?status=In Progress', icon: <FileCheck className="h-4 w-4" />, variant: 'info' },
      { title: 'Evidence Required', value: myActions.filter(action => action.status === 'Evidence Required').length, detail: 'Actions needing proof of work', href: '/corrective-actions?status=Evidence Required', icon: <Upload className="h-4 w-4" />, variant: 'warning' },
      { title: 'Overdue', value: myActions.filter(isCorrectiveActionOverdue).length, detail: 'Your actions past due', href: '/corrective-actions?status=Overdue', icon: <AlertTriangle className="h-4 w-4" />, variant: 'critical' },
    ];
    queueTitle = 'My Action Queue';
    queueDescription = 'Only corrective actions assigned to you are shown here.';
    queue = myActions.filter(action => action.status !== 'Complete').slice(0, 6).map(action => ({
      id: action.id, title: action.title, meta: `${action.priority} priority · Due ${action.dueDate}`,
      status: `${action.status} · ${action.percentComplete}%`, href: `/corrective-actions?action=${action.id}`,
    }));
    quickActions = [
      { label: 'Open My Actions', href: '/corrective-actions', icon: <Wrench className="h-4 w-4" />, primary: true },
      { label: 'Upload Evidence', href: '/evidence/upload', icon: <Upload className="h-4 w-4" /> },
    ];
  } else if (currentRole === 'Auditor / Reviewer') {
    metrics = [
      { title: 'Pending My Review', value: pendingAuditorEvidence.length, detail: 'Evidence without a recommendation', href: '/evidence?status=Pending Review', icon: <FileSearch className="h-4 w-4" />, variant: 'warning' },
      { title: 'Open Findings', value: auditFindings.filter(finding => finding.closeoutStatus !== 'Closed').length, detail: 'Findings available for review', href: '/audit-findings', icon: <ClipboardList className="h-4 w-4" /> },
      { title: 'Under Review', value: openGaps.filter(gap => gap.status === 'Under Review').length, detail: 'PSI gaps in reviewer stage', href: '/psi-gaps?status=Under Review', icon: <ShieldAlert className="h-4 w-4" />, variant: 'info' },
      { title: 'Recommendations Sent', value: evidence.filter(item => Boolean(item.reviewRecommendation)).length, detail: 'Forwarded to Compliance', href: '/evidence', icon: <CheckCircle2 className="h-4 w-4" />, variant: 'success' },
    ];
    queueTitle = 'Evidence Awaiting Recommendation';
    queueDescription = 'Add comments and recommend approval or rejection. Final decisions remain with Compliance.';
    queue = pendingAuditorEvidence.slice(0, 6).map(item => ({
      id: item.id, title: item.title, meta: `${item.evidenceType} · Uploaded by ${item.uploadedBy}`,
      status: 'Pending recommendation', href: `/evidence?item=${item.id}`,
    }));
    quickActions = [
      { label: 'Review Pending Evidence', href: '/evidence?status=Pending Review', icon: <FileSearch className="h-4 w-4" />, primary: true },
      { label: 'Review Audit Findings', href: '/audit-findings', icon: <ClipboardList className="h-4 w-4" /> },
    ];
  } else if (currentRole === 'Compliance Manager') {
    metrics = [
      { title: 'Awaiting Final Decision', value: pendingComplianceEvidence.length, detail: 'Evidence with auditor recommendations', href: '/evidence?status=Pending Review', icon: <FileSearch className="h-4 w-4" />, variant: 'warning' },
      { title: 'Ready to Close', value: readyToClose.length, detail: 'Approved PSI gaps awaiting closeout', href: '/psi-gaps?status=Under Review', icon: <CheckCircle2 className="h-4 w-4" />, variant: 'success' },
      { title: 'Open PSI Gaps', value: openGaps.length, detail: 'Items requiring final oversight', href: '/psi-gaps', icon: <ShieldAlert className="h-4 w-4" /> },
      { title: 'Rejected Evidence', value: evidence.filter(item => item.reviewStatus === 'Rejected').length, detail: 'Replacement evidence required', href: '/evidence?status=Rejected', icon: <AlertTriangle className="h-4 w-4" />, variant: 'critical' },
    ];
    queueTitle = 'Auditor Recommendations';
    queueDescription = 'Review the recommendation and record the final evidence decision.';
    queue = pendingComplianceEvidence.slice(0, 6).map(item => ({
      id: item.id, title: item.title, meta: `${item.reviewRecommendation} recommended by ${item.recommendedBy || item.reviewer}`,
      status: 'Final decision required', href: `/evidence?item=${item.id}`,
    }));
    quickActions = [
      { label: 'Make Evidence Decisions', href: '/evidence?status=Pending Review', icon: <FileSearch className="h-4 w-4" />, primary: true },
      { label: 'Review PSI Gaps', href: '/psi-gaps', icon: <ShieldAlert className="h-4 w-4" /> },
      { label: 'Open Closeout Trail', href: '/closeout-trail', icon: <FolderOpen className="h-4 w-4" /> },
    ];
  } else {
    const assetCount = sites.reduce((total, site) => total + site.assets.length, 0);
    metrics = [
      { title: 'Demo Users', value: users.length, detail: 'Users and role assignments', href: '/admin/users', icon: <Users className="h-4 w-4" /> },
      { title: 'Sites', value: sites.length, detail: 'Configured operating locations', href: '/admin/sites', icon: <MapPin className="h-4 w-4" /> },
      { title: 'Assets', value: assetCount, detail: 'Equipment records across sites', href: '/admin/sites', icon: <Building2 className="h-4 w-4" /> },
      { title: 'Demo Records', value: psiGaps.length + correctiveActions.length + evidence.length, detail: 'Operational records, read-only here', href: '/admin/activity', icon: <FolderOpen className="h-4 w-4" />, variant: 'info' },
    ];
    queueTitle = 'Administration Areas';
    queueDescription = 'Configuration and demo-data controls available to the Administrator.';
    queue = [
      { id: 'USERS', title: 'Users & Roles', meta: 'Manage access, assignments, and status', status: `${users.length} users`, href: '/admin/users' },
      { id: 'SITES', title: 'Sites & Assets', meta: 'Maintain locations and equipment records', status: `${sites.length} sites`, href: '/admin/sites' },
      { id: 'SETTINGS', title: 'Reference Data & Settings', meta: 'Categories, statuses, evidence types, and preferences', status: 'Configure', href: '/admin/settings' },
      { id: 'DATA', title: 'Demo Data & Activity', meta: 'Review activity or restore default dummy data', status: 'Demo only', href: '/admin/activity' },
    ];
    quickActions = [
      { label: 'Manage Users & Roles', href: '/admin/users', icon: <UserCog className="h-4 w-4" />, primary: true },
      { label: 'Manage Sites & Assets', href: '/admin/sites', icon: <Building2 className="h-4 w-4" /> },
      { label: 'Open Settings', href: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
    ];
  }

  const relevantActivity = activityFeed.filter(event => {
    if (currentRole === 'Admin') return true;
    if (currentRole === 'Field Supervisor') return event.user === currentUser.name || myNotes.some(note => note.id === event.recordId);
    if (currentRole === 'Operations Manager') return event.user === currentUser.name || myActions.some(action => action.id === event.recordId);
    if (currentRole === 'Auditor / Reviewer') return ['evidence', 'audit-finding'].includes(event.recordType);
    if (currentRole === 'Compliance Manager') return ['evidence', 'psi-gap'].includes(event.recordType);
    return ['field-note', 'psi-gap', 'corrective-action'].includes(event.recordType);
  });

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard' }]}>
      <div className="mx-auto max-w-[1380px] space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary">
              {roleDisplayName(currentRole)} workspace
            </div>
            <h1 className="text-2xl font-bold">{workspace.dashboardTitle}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{workspace.dashboardDescription}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.slice(0, 2).map(action => (
              <Button key={action.href} size="sm" variant={action.primary ? 'default' : 'outline'} className="h-8 gap-1.5 text-xs" onClick={() => router.push(action.href)}>
                {action.icon}{action.label}
              </Button>
            ))}
          </div>
        </div>

        {currentRole !== 'Admin' && (
          <div className="grid grid-cols-5 overflow-hidden rounded-lg border bg-card">
            {WORKFLOW.map((step, index) => {
              const active = step.role === currentRole;
              return (
                <div key={step.role} className={`relative min-w-0 border-r px-2 py-3 last:border-r-0 ${active ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>
                  <p className={`truncate text-[10px] font-medium ${active ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>Step {index + 1}</p>
                  <p className="truncate text-xs font-semibold">{step.label}</p>
                  <p className={`hidden truncate text-[10px] sm:block ${active ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>{roleDisplayName(step.role)}</p>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map(metric => (
            <MetricCard key={metric.title} {...metric} onClick={() => router.push(metric.href)} />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-sm">{queueTitle}</CardTitle>
                  <CardDescription className="mt-1 text-xs">{queueDescription}</CardDescription>
                </div>
                {queue.length > 0 && <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">{queue.length}</span>}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {queue.length > 0 ? (
                <div className="divide-y">
                  {queue.map(item => (
                    <Link key={item.id} href={item.href} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                      <span className="w-20 shrink-0 font-mono text-[11px] font-medium text-primary">{item.id}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.meta}</p>
                      </div>
                      <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{item.status}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-12 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
                  <p className="mt-2 text-sm font-medium">Queue is clear</p>
                  <p className="text-xs text-muted-foreground">There are no items requiring your role right now.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Relevant Activity</CardTitle>
              <CardDescription className="text-xs">Updates connected to your role and assigned work.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityTimeline events={relevantActivity} maxItems={6} compact />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm">Available Actions</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {quickActions.map(action => (
              <Button key={action.href} variant={action.primary ? 'default' : 'outline'} size="sm" className="h-8 gap-1.5 text-xs" onClick={() => router.push(action.href)}>
                {action.icon}{action.label}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
