'use client';

import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import type { ActivityEvent } from '@/lib/types';
import { UserAvatar } from './UserAvatar';
import { cn } from '@/lib/utils';
import {
  PlusCircle, ArrowRightCircle, Upload, CheckCircle, XCircle,
  MessageSquare, Link2, AlertOctagon, CheckSquare, Clock, RefreshCw
} from 'lucide-react';

const eventIcons: Record<string, { icon: React.ReactNode; color: string }> = {
  created: { icon: <PlusCircle className="h-3.5 w-3.5" />, color: 'text-blue-600 bg-blue-50 dark:text-blue-400 dark:bg-blue-950' },
  updated: { icon: <RefreshCw className="h-3.5 w-3.5" />, color: 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800' },
  status_changed: { icon: <ArrowRightCircle className="h-3.5 w-3.5" />, color: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-950' },
  owner_assigned: { icon: <ArrowRightCircle className="h-3.5 w-3.5" />, color: 'text-violet-600 bg-violet-50 dark:text-violet-400 dark:bg-violet-950' },
  evidence_uploaded: { icon: <Upload className="h-3.5 w-3.5" />, color: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950' },
  evidence_approved: { icon: <CheckCircle className="h-3.5 w-3.5" />, color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950' },
  evidence_rejected: { icon: <XCircle className="h-3.5 w-3.5" />, color: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950' },
  comment_added: { icon: <MessageSquare className="h-3.5 w-3.5" />, color: 'text-slate-600 bg-slate-100 dark:text-slate-400 dark:bg-slate-800' },
  linked: { icon: <Link2 className="h-3.5 w-3.5" />, color: 'text-teal-600 bg-teal-50 dark:text-teal-400 dark:bg-teal-950' },
  escalated: { icon: <AlertOctagon className="h-3.5 w-3.5" />, color: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950' },
  closed: { icon: <CheckSquare className="h-3.5 w-3.5" />, color: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950' },
  due_date_changed: { icon: <Clock className="h-3.5 w-3.5" />, color: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950' },
  review_requested: { icon: <RefreshCw className="h-3.5 w-3.5" />, color: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950' },
  reviewer_assigned: { icon: <ArrowRightCircle className="h-3.5 w-3.5" />, color: 'text-purple-600 bg-purple-50 dark:text-purple-400 dark:bg-purple-950' },
};

function getRecordLink(event: ActivityEvent): string {
  switch (event.recordType) {
    case 'psi-gap': return `/psi-gaps/${event.recordId}`;
    case 'corrective-action': return `/corrective-actions?action=${event.recordId}`;
    case 'evidence': return `/evidence`;
    case 'field-note': return `/field-notes`;
    case 'audit-finding': return `/audit-findings`;
    case 'site': return `/sites/${event.recordId}`;
    default: return '#';
  }
}

interface ActivityTimelineProps {
  events: ActivityEvent[];
  maxItems?: number;
  showDate?: boolean;
  compact?: boolean;
}

export function ActivityTimeline({ events, maxItems = 20, showDate = false, compact = false }: ActivityTimelineProps) {
  const displayed = events.slice(0, maxItems);

  if (displayed.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No activity recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {displayed.map((event, idx) => {
        const iconConfig = eventIcons[event.action] || eventIcons.updated;
        const isLast = idx === displayed.length - 1;

        return (
          <div key={event.id} className="flex gap-3 group">
            {/* Timeline line + icon */}
            <div className="flex flex-col items-center shrink-0">
              <div className={cn('p-1.5 rounded-full shrink-0', iconConfig.color)}>
                {iconConfig.icon}
              </div>
              {!isLast && <div className="w-px flex-1 bg-border mt-1 mb-1 min-h-[12px]" />}
            </div>

            {/* Content */}
            <div className={cn('pb-4 min-w-0 flex-1', compact && 'pb-2.5')}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <UserAvatar name={event.user} size="xs" />
                  <span className="text-xs font-medium text-foreground">{event.user}</span>
                  <span className="text-[10px] text-muted-foreground">· {event.userRole}</span>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 mt-0.5">
                  {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{event.description}</p>
              {(event.previousValue || event.newValue) && (
                <div className="flex items-center gap-1.5 mt-1">
                  {event.previousValue && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground line-through">
                      {event.previousValue}
                    </span>
                  )}
                  {event.previousValue && event.newValue && (
                    <span className="text-[10px] text-muted-foreground">→</span>
                  )}
                  {event.newValue && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                      {event.newValue}
                    </span>
                  )}
                </div>
              )}
              {showDate && (
                <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                  {format(new Date(event.timestamp), 'MMM d, yyyy h:mm a')}
                </p>
              )}
              {event.recordId && (
                <Link href={getRecordLink(event)} className="text-[11px] text-primary hover:underline mt-0.5 inline-block">
                  {event.recordId}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
