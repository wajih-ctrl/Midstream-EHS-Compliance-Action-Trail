'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { ActivityTimeline } from '@/components/shared/ActivityTimeline';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Gauge, Users, MapPin, Settings, Database, Shield,
  Bell, BarChart3, ArrowRight, RefreshCw, AlertTriangle,
  CheckCircle2, Activity, UserCog,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { MOCK_USERS } from '@/lib/mock-data';

export default function AdminPage() {
  const router = useRouter();
  const { psiGaps, correctiveActions, evidence, sites, activityFeed, currentUser } = useAppStore();

  const stats = {
    users: MOCK_USERS.length,
    sites: sites.length,
    totalGaps: psiGaps.length,
    openGaps: psiGaps.filter(g => g.closeoutStatus === 'Open').length,
    totalActions: correctiveActions.length,
    totalEvidence: evidence.length,
    pendingReview: evidence.filter(e => e.reviewStatus === 'Pending Review').length,
    activityEvents: activityFeed.length,
  };

  const adminCards = [
    {
      title: 'User Management',
      desc: 'View, add, and manage user accounts, roles, and site assignments.',
      icon: <Users className="h-5 w-5" />,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950',
      href: '/admin/users',
      badge: `${stats.users} users`,
    },
    {
      title: 'Sites & Assets',
      desc: 'Add and configure operating sites, assets, and equipment systems.',
      icon: <MapPin className="h-5 w-5" />,
      color: 'text-teal-600 bg-teal-50 dark:bg-teal-950',
      href: '/admin/sites',
      badge: `${stats.sites} sites`,
    },
    {
      title: 'System Settings',
      desc: 'Configure platform-wide settings, taxonomies, and reference data.',
      icon: <Settings className="h-5 w-5" />,
      color: 'text-slate-600 bg-slate-100 dark:bg-slate-800',
      href: '/admin/settings',
      badge: null,
    },
    {
      title: 'Activity Log',
      desc: 'View all system events, user actions, and audit trail entries.',
      icon: <Activity className="h-5 w-5" />,
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950',
      href: '/admin/activity',
      badge: `${stats.activityEvents} events`,
    },
    {
      title: 'Data & Reset',
      desc: 'Reset mock data to defaults or refresh the prototype environment.',
      icon: <Database className="h-5 w-5" />,
      color: 'text-orange-600 bg-orange-50 dark:bg-orange-950',
      href: '/admin/settings#data',
      badge: 'Mock data',
    },
    {
      title: 'Roles & Permissions',
      desc: 'Review the access control matrix and role capabilities.',
      icon: <Shield className="h-5 w-5" />,
      color: 'text-purple-600 bg-purple-50 dark:bg-purple-950',
      href: '/admin/settings#taxonomies',
      badge: `${MOCK_USERS.length} roles defined`,
    },
  ];

  return (
    <AppShell breadcrumbs={[{ label: 'Admin' }]}>
      <div className="p-6 max-w-[1200px] mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">Admin Console</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage users, sites, system settings, and view audit trail activity.
            </p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 text-xs font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
            Prototype Mode
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Users', value: stats.users, color: 'text-blue-600' },
            { label: 'Operating Sites', value: stats.sites, color: 'text-teal-600' },
            { label: 'PSI Gaps', value: stats.totalGaps, color: 'text-indigo-600' },
            { label: 'Evidence Files', value: stats.totalEvidence, color: 'text-amber-600' },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
                <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Admin section cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {adminCards.map(card => (
            <Link key={card.title} href={card.href}
              className={cn('block bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow group')}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className={cn('p-2 rounded-lg', card.color)}>
                  {card.icon}
                </div>
                {card.badge && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                    {card.badge}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">{card.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
              {card.href !== '#' && (
                <div className="flex items-center gap-1 mt-3 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                  Open <ArrowRight className="h-3 w-3" />
                </div>
              )}
            </Link>
          ))}
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Users table */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">System Users</CardTitle>
                <Link href="/admin/users" className="inline-flex items-center h-6 px-1 text-xs gap-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">User</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Role</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Open Items</th>
                      <th className="text-left px-4 py-2 text-muted-foreground font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_USERS.map(u => (
                      <tr key={u.id} className="border-b border-border hover:bg-muted/30">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <UserAvatar name={u.name} size="xs" />
                            <div>
                              <p className="font-medium text-foreground">{u.name}</p>
                              <p className="text-[10px] text-muted-foreground">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">{u.role}</td>
                        <td className="px-4 py-2.5">
                          <span className={cn('font-medium', u.openItems > 0 ? 'text-amber-600' : 'text-muted-foreground')}>
                            {u.openItems}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={cn('inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded border',
                            u.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 border-slate-200')}>
                            {u.status === 'Active' ? <CheckCircle2 className="h-2.5 w-2.5" /> : <AlertTriangle className="h-2.5 w-2.5" />}
                            {u.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Recent activity */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Recent System Activity</CardTitle>
                <Link href="/admin/activity" className="inline-flex items-center h-6 px-1 text-xs gap-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ActivityTimeline events={activityFeed} maxItems={8} compact />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
