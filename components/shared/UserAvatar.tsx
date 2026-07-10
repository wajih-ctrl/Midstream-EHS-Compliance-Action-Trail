'use client';

import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const colorMap: Record<string, string> = {
  'bg-indigo-600': 'bg-indigo-600',
  'bg-teal-600': 'bg-teal-600',
  'bg-amber-600': 'bg-amber-600',
  'bg-blue-600': 'bg-blue-600',
  'bg-purple-600': 'bg-purple-600',
  'bg-slate-600': 'bg-slate-600',
  'bg-emerald-600': 'bg-emerald-600',
  'bg-rose-600': 'bg-rose-600',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getColorFromName(name: string): string {
  const colors = Object.values(colorMap);
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}

export function UserAvatar({ name, color, size = 'sm', className }: UserAvatarProps) {
  const sizeClasses = {
    xs: 'h-5 w-5 text-[9px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
  };

  const bgColor = color || getColorFromName(name);

  return (
    <div className={cn(
      'rounded-full flex items-center justify-center text-white font-semibold shrink-0',
      sizeClasses[size],
      bgColor,
      className
    )}>
      {getInitials(name)}
    </div>
  );
}
