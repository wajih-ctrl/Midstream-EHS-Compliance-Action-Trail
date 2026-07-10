'use client';

import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Activity, Search, Download, Filter, ChevronDown,
  ShieldAlert, Wrench, FolderOpen, ClipboardList, FileSearch, MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { downloadCsv } from '@/lib/export';
import { format, formatDistanceToNow } from 'date-fns';
import type { ActivityEventType } from '@/lib/types';

const RECORD_ICONS: Record<string, React.ReactNode> = {
  'psi-gap': <ShieldAlert className="h-3.5 w-3.5 text-indigo-500" />,
  'corrective-action': <Wrench className="h-3.5 w-3.5 text-blue-500" />,
  'evidence': <FolderOpen className="h-3.5 w-3.5 text-amber-500" />,
  'field-note': <ClipboardList className="h-3.5 w-3.5 text-teal-500" />,
  'audit-finding': <FileSearch className="h-3.5 w-3.5 text-purple-500" />,
  'site': <MapPin className="h-3.5 w-3.5 text-slate-500" />,
};

const ACTION_LABELS: Record<ActivityEventType, string> = {
  'created': 'Created',
  'updated': 'Updated',
  'status_changed': 'Status changed',
  'owner_assigned': 'Owner assigned',
  'evidence_uploaded': 'Evidence uploaded',
  'evidence_approved': 'Evidence approved',
  'evidence_rejected': 'Evidence rejected',
  'comment_added': 'Comment added',
  'linked': 'Record linked',
  'escalated': 'Escalated',
  'closed': 'Closed',
  'due_date_changed': 'Due date changed',
  'review_requested': 'Review requested',
  'reviewer_assigned': 'Reviewer assigned',
};

const ACTION_COLORS: Partial<Record<ActivityEventType, string>> = {
  'created': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'closed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'evidence_approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'escalated': 'bg-red-50 text-red-700 border-red-200',
  'evidence_rejected': 'bg-red-50 text-red-700 border-red-200',
  'status_changed': 'bg-blue-50 text-blue-700 border-blue-200',
  'evidence_uploaded': 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function AdminActivityPage() {
  const { activityFeed, psiGaps } = useAppStore();

  const [search, setSearch] = useState('');
  const [recordTypeFilter, setRecordTypeFilter] = useState('');
  const [actionFilter, setActionFilter] = useState<ActivityEventType | ''>('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  // Gather all activity from all gaps + global feed
  const allActivity = useMemo(() => {
    const gapActivity = psiGaps.flatMap(g => g.activityHistory);
    const allEvents = [...activityFeed, ...gapActivity];
    // Deduplicate by id
    const seen = new Set<string>();
    return allEvents.filter(e => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activityFeed, psiGaps]);

  const filtered = useMemo(() => allActivity.filter(e => {
    const matchSearch = !search || [e.description, e.user, e.recordId]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchType = !recordTypeFilter || e.recordType === recordTypeFilter;
    const matchAction = !actionFilter || e.action === actionFilter;
    return matchSearch && matchType && matchAction;
  }), [allActivity, search, recordTypeFilter, actionFilter]);

  const paginated = filtered.slice(0, page * PAGE_SIZE);

  return (
    <AppShell breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Activity Log' }]}>
      <div className="p-6 max-w-[1100px] mx-auto space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Activity Log</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Complete audit trail of all user actions across the compliance platform.
            </p>
          </div>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('activity-log', filtered.map(event => ({ Time: event.timestamp, User: event.user, Role: event.userRole, RecordType: event.recordType, RecordID: event.recordId, Action: event.action, Description: event.description })))}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search activity…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-8 h-8 text-sm" />
          </div>
          <select value={recordTypeFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setRecordTypeFilter(e.target.value); setPage(1); }}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">All Record Types</option>
            {['psi-gap', 'corrective-action', 'evidence', 'field-note', 'audit-finding', 'site', 'system'].map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={actionFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setActionFilter(e.target.value as ActivityEventType | ''); setPage(1); }}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">All Actions</option>
            {(Object.entries(ACTION_LABELS) as [ActivityEventType, string][]).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} events</p>

        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {['Timestamp', 'User', 'Action', 'Record', 'Description'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map(event => (
                  <tr key={event.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div>
                        <p className="font-medium">{format(new Date(event.timestamp), 'MMM d, HH:mm')}</p>
                        <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}</p>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <UserAvatar name={event.user} size="xs" />
                        <div>
                          <p className="font-medium">{event.user}</p>
                          <p className="text-[10px] text-muted-foreground">{event.userRole}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={cn(
                        'inline-flex items-center text-[11px] px-1.5 py-0.5 rounded border whitespace-nowrap',
                        ACTION_COLORS[event.action] || 'bg-muted text-muted-foreground border-border'
                      )}>
                        {ACTION_LABELS[event.action] || event.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        {RECORD_ICONS[event.recordType] || null}
                        <span className="font-mono text-primary">{event.recordId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 max-w-[280px]">
                      <p className="text-muted-foreground line-clamp-2 leading-snug">{event.description}</p>
                      {(event.previousValue || event.newValue) && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {event.previousValue && <span className="line-through mr-1">{event.previousValue}</span>}
                          {event.newValue && <span className="text-primary">→ {event.newValue}</span>}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-muted-foreground text-xs">No activity events found</div>
          )}
          {paginated.length < filtered.length && (
            <div className="p-4 text-center border-t border-border">
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => setPage(p => p + 1)}>
                <ChevronDown className="h-3.5 w-3.5" />
                Load more ({filtered.length - paginated.length} remaining)
              </Button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
