'use client';

import { cn } from '@/lib/utils';
import type { RiskLevel, PSIGapStatus, CorrectiveActionStatus, EvidenceStatus, Priority } from '@/lib/types';
import {
  AlertTriangle, AlertOctagon, Minus, Circle, CheckCircle2,
  Clock, ArrowUpCircle, FileSearch, Hourglass, XCircle, Upload,
  FileCheck, FileClock, FileX, FileQuestion
} from 'lucide-react';

// ─── Risk Badge ───────────────────────────────────────────────────────────────

interface RiskBadgeProps {
  level: RiskLevel;
  showIcon?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function RiskBadge({ level, showIcon = true, size = 'sm', className }: RiskBadgeProps) {
  const configs: Record<RiskLevel, { label: string; icon: React.ReactNode; classes: string }> = {
    critical: {
      label: 'Critical',
      icon: <AlertOctagon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
      classes: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
    },
    high: {
      label: 'High',
      icon: <AlertTriangle className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
      classes: 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
    },
    medium: {
      label: 'Medium',
      icon: <Minus className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
      classes: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
    },
    low: {
      label: 'Low',
      icon: <Circle className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
      classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
    },
  };

  const config = configs[level];
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded font-medium',
      size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
      config.classes, className
    )}>
      {showIcon && config.icon}
      {config.label}
    </span>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: PSIGapStatus | CorrectiveActionStatus | string;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  const configs: Record<string, { icon: React.ReactNode; classes: string }> = {
    'Open': { icon: <Circle className="h-2.5 w-2.5" />, classes: 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600' },
    'Assigned': { icon: <ArrowUpCircle className="h-2.5 w-2.5" />, classes: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800' },
    'In Progress': { icon: <Hourglass className="h-2.5 w-2.5" />, classes: 'bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-800' },
    'Evidence Pending': { icon: <Upload className="h-2.5 w-2.5" />, classes: 'bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800' },
    'Evidence Required': { icon: <Upload className="h-2.5 w-2.5" />, classes: 'bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800' },
    'Under Review': { icon: <FileSearch className="h-2.5 w-2.5" />, classes: 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800' },
    'Submitted for Review': { icon: <FileSearch className="h-2.5 w-2.5" />, classes: 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800' },
    'Overdue': { icon: <AlertTriangle className="h-2.5 w-2.5" />, classes: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800' },
    'Closed': { icon: <CheckCircle2 className="h-2.5 w-2.5" />, classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' },
    'Escalated': { icon: <AlertOctagon className="h-2.5 w-2.5" />, classes: 'bg-red-100 text-red-800 border border-red-300 dark:bg-red-900 dark:text-red-300 dark:border-red-700' },
    'Not Started': { icon: <Circle className="h-2.5 w-2.5" />, classes: 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600' },
    'Blocked': { icon: <XCircle className="h-2.5 w-2.5" />, classes: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800' },
    'Complete': { icon: <CheckCircle2 className="h-2.5 w-2.5" />, classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800' },
    // Review statuses
    'Not Submitted': { icon: <FileQuestion className="h-2.5 w-2.5" />, classes: 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400' },
    'Pending Review': { icon: <FileClock className="h-2.5 w-2.5" />, classes: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300' },
    'Approved': { icon: <FileCheck className="h-2.5 w-2.5" />, classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300' },
    'Rejected': { icon: <FileX className="h-2.5 w-2.5" />, classes: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300' },
  };

  const config = configs[status] || {
    icon: <Circle className="h-2.5 w-2.5" />,
    classes: 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300',
  };

  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded font-medium whitespace-nowrap',
      size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
      config.classes, className
    )}>
      {config.icon}
      {status}
    </span>
  );
}

// ─── Evidence Status Badge ────────────────────────────────────────────────────

interface EvidenceStatusBadgeProps {
  status: EvidenceStatus | string;
  size?: 'sm' | 'md';
  className?: string;
}

export function EvidenceStatusBadge({ status, size = 'sm', className }: EvidenceStatusBadgeProps) {
  const configs: Record<string, { icon: React.ReactNode; classes: string }> = {
    'Missing': { icon: <FileQuestion className="h-2.5 w-2.5" />, classes: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300' },
    'Draft': { icon: <FileClock className="h-2.5 w-2.5" />, classes: 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400' },
    'Uploaded': { icon: <Upload className="h-2.5 w-2.5" />, classes: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950 dark:text-blue-300' },
    'Pending Review': { icon: <FileClock className="h-2.5 w-2.5" />, classes: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300' },
    'Approved': { icon: <FileCheck className="h-2.5 w-2.5" />, classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300' },
    'Rejected': { icon: <FileX className="h-2.5 w-2.5" />, classes: 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300' },
    'Replacement Requested': { icon: <FileClock className="h-2.5 w-2.5" />, classes: 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950 dark:text-orange-300' },
  };

  const config = configs[status] || configs['Draft'];
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded font-medium whitespace-nowrap',
      size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
      config.classes, className
    )}>
      {config.icon}
      {status}
    </span>
  );
}

// ─── CA Status Badge (alias) ─────────────────────────────────────────────────

export function CAStatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  return <StatusBadge status={status} size={size} className={className} />;
}

// ─── Priority Badge ───────────────────────────────────────────────────────────

interface PriorityBadgeProps {
  priority: Priority | string;
  size?: 'sm' | 'md';
  className?: string;
}

export function PriorityBadge({ priority, size = 'sm', className }: PriorityBadgeProps) {
  const configs: Record<string, string> = {
    'Critical': 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950 dark:text-red-300',
    'High': 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-950 dark:text-orange-300',
    'Medium': 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300',
    'Low': 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400',
  };
  return (
    <span className={cn(
      'inline-flex items-center rounded font-medium whitespace-nowrap',
      size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
      configs[priority] || configs['Medium'], className
    )}>
      {priority}
    </span>
  );
}
