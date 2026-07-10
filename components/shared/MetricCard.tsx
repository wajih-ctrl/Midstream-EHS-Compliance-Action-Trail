'use client';

import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  detail?: string;
  trend?: { direction: 'up' | 'down' | 'flat'; value: string; label?: string };
  variant?: 'default' | 'critical' | 'warning' | 'success' | 'info';
  onClick?: () => void;
  className?: string;
}

const variantStyles = {
  default: 'bg-card border-border',
  critical: 'bg-card border-red-200 dark:border-red-800',
  warning: 'bg-card border-amber-200 dark:border-amber-800',
  success: 'bg-card border-emerald-200 dark:border-emerald-800',
  info: 'bg-card border-primary/20',
};

const iconVariants = {
  default: 'bg-muted text-muted-foreground',
  critical: 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400',
  warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
  success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
  info: 'bg-primary/10 text-primary',
};

export function MetricCard({
  title, value, icon, detail, trend, variant = 'default', onClick, className,
}: MetricCardProps) {
  const isClickable = !!onClick;

  return (
    <div
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={isClickable ? (e) => e.key === 'Enter' && onClick?.() : undefined}
      className={cn(
        'rounded-lg border p-4 shadow-sm transition-all duration-150',
        variantStyles[variant],
        isClickable && 'cursor-pointer hover:shadow-md hover:-translate-y-0.5',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground mb-1 truncate">{title}</p>
          <p className="text-2xl font-bold text-foreground leading-tight">{value}</p>
          {detail && (
            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{detail}</p>
          )}
          {trend && (
            <div className={cn(
              'flex items-center gap-1 mt-1.5 text-[11px] font-medium',
              trend.direction === 'up' ? 'text-red-600 dark:text-red-400' : '',
              trend.direction === 'down' ? 'text-emerald-600 dark:text-emerald-400' : '',
              trend.direction === 'flat' ? 'text-muted-foreground' : '',
            )}>
              {trend.direction === 'up' && <TrendingUp className="h-3 w-3" />}
              {trend.direction === 'down' && <TrendingDown className="h-3 w-3" />}
              {trend.direction === 'flat' && <Minus className="h-3 w-3" />}
              {trend.value}
              {trend.label && <span className="text-muted-foreground font-normal">{trend.label}</span>}
            </div>
          )}
        </div>
        <div className={cn('p-2 rounded-lg shrink-0', iconVariants[variant])}>
          {icon}
        </div>
      </div>
    </div>
  );
}
