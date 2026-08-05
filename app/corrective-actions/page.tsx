'use client';

import { Suspense, useEffect, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { CAStatusBadge, PriorityBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import {
  Wrench, Search, Eye, Download, User, Calendar,
  FileText, Upload, CheckCircle2, ArrowRight, ChevronRight,
  AlertTriangle, Link2, Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format, differenceInDays } from 'date-fns';
import type { CorrectiveAction, CorrectiveActionStatus, Priority } from '@/lib/types';
import { hasCapability } from '@/lib/permissions';
import { isCorrectiveActionOverdue } from '@/lib/workflow';

function CorrectiveActionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { correctiveActions, fieldNotes, sites, users, psiGaps, currentUser, currentRole, updateCAStatus, updateCANextStep, updateCAAssignment } = useAppStore();
  const canCreate = hasCapability(currentRole, 'createCorrectiveAction');
  const canAssign = hasCapability(currentRole, 'assignWork');
  const canUpdateAssigned = hasCapability(currentRole, 'updateAssignedAction');
  const canUpload = hasCapability(currentRole, 'uploadEvidence');
  const visibleActions = useMemo(() => currentRole === 'Operations Manager'
    ? correctiveActions.filter(action => action.owner === currentUser.name)
    : currentRole === 'EHS Manager'
      ? correctiveActions.filter(action => currentUser.assignedSites.includes(action.linkedSiteId))
    : currentRole === 'Field Supervisor'
      ? correctiveActions.filter(action => fieldNotes.some(note => note.submittedBy === currentUser.name && note.linkedCorrectiveActionId === action.id))
      : correctiveActions, [correctiveActions, currentRole, currentUser.name, fieldNotes]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CorrectiveActionStatus | ''>((searchParams.get('status') as CorrectiveActionStatus) || '');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [siteFilter, setSiteFilter] = useState(searchParams.get('site') || '');
  const dueFilter = searchParams.get('due') || '';
  const [selected, setSelected] = useState<CorrectiveAction | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const actionId = searchParams.get('action');
    const action = visibleActions.find(item => item.id === actionId);
    if (action) { setSelected(action); setDrawerOpen(true); }
  }, [searchParams, visibleActions]);

  const STATUSES: CorrectiveActionStatus[] = ['Not Started', 'Assigned', 'In Progress', 'Blocked', 'Evidence Required', 'Submitted for Review', 'Complete', 'Overdue'];
  const PRIORITIES: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

  const filtered = useMemo(() => visibleActions.filter(a => {
    const matchSearch = !search || [a.id, a.title, a.owner, a.description].some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || (statusFilter === 'Overdue' ? isCorrectiveActionOverdue(a) : a.status === statusFilter);
    const matchPriority = !priorityFilter || a.priority === priorityFilter;
    const matchSite = !siteFilter || a.linkedSiteId === siteFilter;
    const days = differenceInDays(new Date(a.dueDate), new Date());
    const matchDue = dueFilter !== 'week' || (a.status !== 'Complete' && days >= 0 && days <= 7);
    return matchSearch && matchStatus && matchPriority && matchSite && matchDue;
  }), [visibleActions, search, statusFilter, priorityFilter, siteFilter, dueFilter]);

  const stats = useMemo(() => ({
    total: visibleActions.length,
    overdue: visibleActions.filter(isCorrectiveActionOverdue).length,
    inProgress: visibleActions.filter(a => a.status === 'In Progress').length,
    complete: visibleActions.filter(a => a.status === 'Complete').length,
    avgProgress: Math.round(visibleActions.reduce((s, a) => s + a.percentComplete, 0) / (visibleActions.length || 1)),
  }), [visibleActions]);

  return (
    <AppShell breadcrumbs={[{ label: 'Corrective Actions' }]}>
      <div className="p-6 max-w-[1300px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Corrective Actions</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track all remediation tasks linked to PSI gaps, audit findings, and inspection results.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('corrective-actions', filtered.map(a => ({ ID: a.id, Title: a.title, Owner: a.owner, Priority: a.priority, Due: a.dueDate, Status: a.status, Progress: `${a.percentComplete}%` })))}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            {canCreate && <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => router.push('/corrective-actions/new')}>
              <Plus className="h-3.5 w-3.5" /> New Action
            </Button>}
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: stats.total, cls: 'text-foreground' },
            { label: 'Overdue', value: stats.overdue, cls: 'text-red-600', onClick: () => setStatusFilter('Overdue') },
            { label: 'In Progress', value: stats.inProgress, cls: 'text-cyan-600', onClick: () => setStatusFilter('In Progress') },
            { label: 'Complete', value: stats.complete, cls: 'text-emerald-600', onClick: () => setStatusFilter('Complete') },
            { label: 'Avg. Progress', value: `${stats.avgProgress}%`, cls: 'text-primary' },
          ].map(m => (
            <div key={m.label} onClick={m.onClick}
              className={cn('bg-card border border-border rounded-xl p-4', m.onClick && 'cursor-pointer hover:shadow-md transition-shadow')}>
              <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
              <p className={cn('text-2xl font-bold', m.cls)}>{m.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search actions…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          {[
            { value: statusFilter, onChange: (v: string) => setStatusFilter(v as CorrectiveActionStatus | ''), placeholder: 'All Statuses', options: STATUSES.map(s => ({ value: s, label: s })) },
            { value: priorityFilter, onChange: (v: string) => setPriorityFilter(v as Priority | ''), placeholder: 'All Priorities', options: PRIORITIES.map(p => ({ value: p, label: p })) },
            { value: siteFilter, onChange: (v: string) => setSiteFilter(v), placeholder: 'All Sites', options: sites.map(s => ({ value: s.id, label: s.siteCode })) },
          ].map((f, i) => (
            <select key={i} value={f.value} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => f.onChange(e.target.value)}
              className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">{f.placeholder}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} action{filtered.length !== 1 ? 's' : ''} shown</p>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {['Action ID', 'Title', 'Linked Gap', 'Owner', 'Priority', 'Due Date', 'Progress', 'Status', ''].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(action => {
                  const linkedGap = psiGaps.find(g => g.id === action.linkedPSIGapId);
                  const days = differenceInDays(new Date(action.dueDate), new Date());
                  const isOverdue = days < 0 && action.status !== 'Complete';
                  return (
                    <tr key={action.id}
                      className={cn('border-b border-border transition-colors group cursor-pointer hover:bg-muted/30', isOverdue && 'bg-red-50/30 dark:bg-red-950/10')}
                      onClick={() => { setSelected(action); setDrawerOpen(true); }}
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono text-primary font-medium">{action.id}</span>
                      </td>
                      <td className="px-4 py-3 max-w-[220px]">
                        <p className="line-clamp-2 text-foreground font-medium leading-snug">{action.title}</p>
                        {action.nextStep && (
                          <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">Next: {action.nextStep}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {linkedGap ? (
                          <div className="flex items-center gap-1 text-primary">
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="font-mono hover:underline">{linkedGap.id}</span>
                          </div>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <UserAvatar name={action.owner} size="xs" />
                          <span className="text-muted-foreground">{action.owner.split(' ')[0]}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><PriorityBadge priority={action.priority} /></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={cn(
                          isOverdue ? 'text-red-600 font-medium' :
                          days <= 7 ? 'text-amber-600 font-medium' :
                          'text-muted-foreground'
                        )}>
                          {action.status === 'Complete' ? format(new Date(action.dueDate), 'MMM d') :
                           isOverdue ? `${Math.abs(days)}d over` : `${days}d`}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-[80px]">
                          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className={cn('h-full rounded-full', action.percentComplete === 100 ? 'bg-emerald-500' : 'bg-primary')}
                              style={{ width: `${action.percentComplete}%` }} />
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">{action.percentComplete}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><CAStatusBadge status={action.status} /></td>
                      <td className="px-4 py-3">
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12">
              <Wrench className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-sm mb-1">No corrective actions found</p>
              <Button variant="outline" size="sm" onClick={() => { setSearch(''); setStatusFilter(''); setPriorityFilter(''); setSiteFilter(''); }}>
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-xl max-h-[calc(100vh-3.5rem)] overflow-y-auto p-4">
          {selected && (() => {
            const linkedGap = psiGaps.find(g => g.id === selected.linkedPSIGapId);
            const site = sites.find(s => s.id === selected.linkedSiteId);
            const canEditAction = canUpdateAssigned && selected.owner === currentUser.name;
            return (
              <>
                <SheetHeader className="pb-4">
                  <SheetTitle className="text-base">{selected.id}</SheetTitle>
                  <SheetDescription className="text-xs">Assigned {format(new Date(selected.assignedDate), 'MMM d, yyyy')} by {selected.assignedBy}</SheetDescription>
                </SheetHeader>
                <Tabs defaultValue="details">
                  <TabsList className="h-8 w-full">
                    <TabsTrigger value="details" className="text-xs h-7 flex-1">Details</TabsTrigger>
                    <TabsTrigger value="evidence" className="text-xs h-7 flex-1">Evidence ({selected.evidenceIds.length})</TabsTrigger>
                    <TabsTrigger value="activity" className="text-xs h-7 flex-1">Activity ({selected.activityHistory?.length || 0})</TabsTrigger>
                  </TabsList>
                  <TabsContent value="details" className="mt-4 space-y-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CAStatusBadge status={selected.status} />
                      <PriorityBadge priority={selected.priority} />
                    </div>
                    <h3 className="font-semibold text-sm leading-snug">{selected.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
                    {selected.nextStep && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                        <p className="text-[11px] text-primary font-medium mb-0.5">Next Step</p>
                        <p className="text-xs">{selected.nextStep}</p>
                      </div>
                    )}
                    {canAssign && (
                      <div className="rounded-lg border bg-muted/20 p-3 space-y-3">
                        <p className="text-xs font-semibold">Assignment Controls</p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div><p className="text-[11px] text-muted-foreground mb-1">Owner</p><select className="h-8 w-full rounded-md border bg-background px-2 text-xs" value={selected.owner} onChange={e=>{const owner=e.target.value;updateCAAssignment(selected.id,{owner});setSelected({...selected,owner});}}>{users.filter(user=>user.role==='Operations Manager').map(user=><option key={user.id} value={user.name}>{user.name}</option>)}</select></div>
                          <div><p className="text-[11px] text-muted-foreground mb-1">Priority</p><select className="h-8 w-full rounded-md border bg-background px-2 text-xs" value={selected.priority} onChange={e=>{const priority=e.target.value as Priority;updateCAAssignment(selected.id,{priority});setSelected({...selected,priority});}}>{PRIORITIES.map(priority=><option key={priority}>{priority}</option>)}</select></div>
                          <div><p className="text-[11px] text-muted-foreground mb-1">Due date</p><Input type="date" value={selected.dueDate} onChange={e=>{const dueDate=e.target.value;updateCAAssignment(selected.id,{dueDate});setSelected({...selected,dueDate});}} className="h-8 text-xs" /></div>
                        </div>
                      </div>
                    )}
                    {canEditAction && <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs font-semibold">Work Progress</p>
                      <div className="grid grid-cols-2 gap-3"><div><p className="text-[11px] text-muted-foreground mb-1">Update status</p><select className="h-8 w-full rounded-md border bg-background px-2 text-xs" value={selected.status} onChange={e=>{const status=e.target.value as CorrectiveActionStatus;updateCAStatus(selected.id,status,selected.percentComplete);setSelected({...selected,status});}}>{(['Assigned','In Progress','Blocked','Evidence Required','Submitted for Review'] as CorrectiveActionStatus[]).map(status=><option key={status}>{status}</option>)}</select></div><div><p className="text-[11px] text-muted-foreground mb-1">Progress</p><input aria-label="Action progress" type="range" min="0" max="100" step="5" value={selected.percentComplete} onChange={e=>{const progress=Number(e.target.value);updateCAStatus(selected.id,selected.status,progress);setSelected({...selected,percentComplete:progress});}} className="w-full h-8"/></div></div>
                      <div><p className="text-[11px] text-muted-foreground mb-1">Next step or work note</p><Input value={selected.nextStep} onChange={e=>{updateCANextStep(selected.id,e.target.value);setSelected({...selected,nextStep:e.target.value});}} className="h-8 text-xs" /></div>
                    </div>}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{selected.percentComplete}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className={cn('h-full rounded-full', selected.percentComplete === 100 ? 'bg-emerald-500' : 'bg-primary')} style={{ width: `${selected.percentComplete}%` }} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {[
                        { label: 'Owner', value: <div className="flex items-center gap-1.5"><UserAvatar name={selected.owner} size="xs" /><span>{selected.owner}</span></div> },
                        { label: 'Due Date', value: format(new Date(selected.dueDate), 'MMM d, yyyy') },
                        { label: 'Site', value: site?.siteCode || '—' },
                        { label: 'Review Status', value: selected.reviewStatus },
                      ].map(r => (
                        <div key={r.label}>
                          <p className="text-muted-foreground">{r.label}</p>
                          <div className="font-medium mt-0.5">{r.value}</div>
                        </div>
                      ))}
                    </div>
                    {linkedGap && (
                      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 dark:bg-blue-950 dark:border-blue-800">
                        <p className="text-[11px] text-blue-600 mb-1 font-medium">Linked PSI Gap</p>
                        <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">{linkedGap.id}</p>
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">{linkedGap.title}</p>
                        <Button variant="ghost" size="sm" className="mt-1.5 h-6 text-xs gap-1 p-0 text-blue-700 hover:text-blue-800"
                          onClick={() => { setDrawerOpen(false); router.push(`/psi-gaps/${linkedGap.id}`); }}>
                          View gap <ArrowRight className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-2">Required Evidence</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.requiredEvidence.map(e => (
                          <span key={e} className="text-[11px] px-2 py-0.5 rounded bg-muted border border-border">{e}</span>
                        ))}
                      </div>
                    </div>
                    {canUpload && selected.owner === currentUser.name && <Button className="w-full h-8 text-xs gap-1.5" onClick={() => { setDrawerOpen(false); router.push(`/evidence/upload?action=${selected.id}${selected.linkedPSIGapId?`&gap=${selected.linkedPSIGapId}`:''}`); }}>
                      <Upload className="h-3.5 w-3.5" /> Upload Evidence
                    </Button>}
                  </TabsContent>

                  <TabsContent value="evidence" className="mt-4">
                    {selected.evidenceIds.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">No evidence uploaded yet.</div>
                    ) : (
                      <div className="space-y-2">
                        {selected.evidenceIds.map(id => (
                          <div key={id} className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs font-mono flex-1">{id}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setDrawerOpen(false); router.push(`/evidence?item=${id}`); }}><Eye className="h-3 w-3" /></Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="activity" className="mt-4">
                    <ActivityTimeline events={selected.activityHistory || []} maxItems={20} showDate />
                  </TabsContent>
                </Tabs>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

export default function CorrectiveActionsPage() {
  return <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading corrective actions...</div>}><CorrectiveActionsContent /></Suspense>;
}
