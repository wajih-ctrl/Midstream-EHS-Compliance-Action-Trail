'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { UserAvatar } from '@/components/shared/UserAvatar';
import {
  LayoutDashboard, MapPin, ShieldAlert, FileText, ClipboardList,
  Wrench, FolderOpen, CheckSquare, Search, BarChart3, Settings,
  ChevronLeft, ChevronRight, Plus, Bell, ChevronDown, LogOut,
  User, RefreshCw, AlertTriangle, Upload, Gauge, Menu, Layers
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { canAccessRoute, hasCapability, roleDisplayName, ROLE_WORKSPACES } from '@/lib/permissions';
import { isCorrectiveActionOverdue } from '@/lib/workflow';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  exact?: boolean;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
  { label: 'Sites & Assets', href: '/sites', icon: <MapPin className="h-4 w-4" /> },
  { label: 'PSI Gaps', href: '/psi-gaps', icon: <ShieldAlert className="h-4 w-4" /> },
  { label: 'Field Notes', href: '/field-notes', icon: <FileText className="h-4 w-4" /> },
  { label: 'Audit Findings', href: '/audit-findings', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Corrective Actions', href: '/corrective-actions', icon: <Wrench className="h-4 w-4" /> },
  { label: 'Evidence', href: '/evidence', icon: <FolderOpen className="h-4 w-4" /> },
  { label: 'Closeout Trail', href: '/closeout-trail', icon: <CheckSquare className="h-4 w-4" /> },
  { label: 'Search', href: '/search', icon: <Search className="h-4 w-4" /> },
  { label: 'Reports', href: '/reports', icon: <BarChart3 className="h-4 w-4" /> },
];

const adminNavItems: NavItem[] = [
  { label: 'Administration', href: '/admin', icon: <Gauge className="h-4 w-4" />, exact: true, adminOnly: true },
  { label: 'Users & Roles', href: '/admin/users', icon: <User className="h-4 w-4" />, adminOnly: true },
  { label: 'Sites & Assets', href: '/admin/sites', icon: <MapPin className="h-4 w-4" />, adminOnly: true },
  { label: 'Settings & Data', href: '/admin/settings', icon: <Settings className="h-4 w-4" />, adminOnly: true },
  { label: 'Activity Log', href: '/admin/activity', icon: <ClipboardList className="h-4 w-4" />, adminOnly: true },
];

interface AppShellProps {
  children: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}

function NavLink({ item, collapsed, active, onNavigate }: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  onNavigate: () => void;
}) {
  const linkEl = (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        'flex items-center gap-2.5 rounded-md text-[13px] font-medium transition-colors',
        collapsed ? 'h-9 w-9 justify-center' : 'h-9 px-2.5',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
      )}
    >
      {item.icon}
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <span className={cn(
              'text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center',
              active ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
            )}>
              {item.badge}
            </span>
          )}
        </>
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={linkEl} />
        <TooltipContent side="right" className="text-xs">
          {item.label}
          {item.badge !== undefined && item.badge > 0 && (
            <span className="ml-1.5 bg-red-500 text-white text-[10px] px-1 rounded-full">{item.badge}</span>
          )}
        </TooltipContent>
      </Tooltip>
    );
  }

  return linkEl;
}

export function AppShell({ children, breadcrumbs }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, currentRole, hasHydrated, sidebarCollapsed, setSidebarCollapsed, darkMode, psiGaps, correctiveActions, evidence } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const roleWorkspace = ROLE_WORKSPACES[currentRole];
  const canUseRoute = !hasHydrated || canAccessRoute(currentRole, pathname);
  const visibleActions = correctiveActions.filter(action =>
    currentRole === 'Operations Manager'
      ? action.owner === currentUser.name
      : currentRole === 'EHS Manager'
        ? currentUser.assignedSites.includes(action.linkedSiteId)
        : true,
  );
  const overdueAlertCount = ['EHS Manager', 'Operations Manager'].includes(currentRole)
    ? visibleActions.filter(isCorrectiveActionOverdue).length
    : 0;
  const pendingEvidenceCount = currentRole === 'Auditor / Reviewer'
    ? evidence.filter(e => e.reviewStatus === 'Pending Review' && !e.reviewRecommendation).length
    : currentRole === 'Compliance Manager'
      ? evidence.filter(e => e.reviewStatus === 'Pending Review' && Boolean(e.reviewRecommendation)).length
      : 0;
  const notificationCount = overdueAlertCount + pendingEvidenceCount;

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (hasHydrated && !canUseRoute) {
      toast.error(`${roleDisplayName(currentRole)} does not have access to that action.`);
      router.replace('/dashboard');
    }
  }, [canUseRoute, currentRole, hasHydrated, router]);

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + '/');
  };

  const visibleOpenGapCount = psiGaps.filter(gap => gap.closeoutStatus === 'Open' && (
    currentRole === 'EHS Manager' ? currentUser.assignedSites.includes(gap.siteId) : true
  )).length;
  const liveNavItems = navItems.map(item => item.href === '/psi-gaps'
    ? { ...item, badge: visibleOpenGapCount }
    : item.href === '/corrective-actions'
      ? { ...item, badge: visibleActions.filter(isCorrectiveActionOverdue).length }
      : item);
  const allNavItems = [...liveNavItems, ...adminNavItems]
    .filter(item => roleWorkspace.navigation.includes(item.href));

  const createItems = [
    hasCapability(currentRole, 'createPSIGap') && {
      label: 'New PSI Gap', href: '/psi-gaps/new', icon: <ShieldAlert className="h-3.5 w-3.5 text-muted-foreground" />,
    },
    hasCapability(currentRole, 'reportObservation') && {
      label: 'New Field Observation', href: '/field-notes#new', icon: <FileText className="h-3.5 w-3.5 text-muted-foreground" />,
    },
    hasCapability(currentRole, 'createCorrectiveAction') && {
      label: 'New Corrective Action', href: '/corrective-actions/new', icon: <Wrench className="h-3.5 w-3.5 text-muted-foreground" />,
    },
    hasCapability(currentRole, 'uploadEvidence') && {
      label: 'Upload Evidence', href: '/evidence/upload', icon: <Upload className="h-3.5 w-3.5 text-muted-foreground" />,
    },
  ].filter(Boolean) as Array<{ label: string; href: string; icon: React.ReactNode }>;

  if (!hasHydrated || !canUseRoute) return null;

  return (
    <TooltipProvider delay={400}>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Mobile overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside className={cn(
          'fixed lg:relative z-50 h-full flex flex-col transition-all duration-200',
          'bg-sidebar border-r border-sidebar-border',
          sidebarCollapsed ? 'w-14' : 'w-56',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}>
          {/* Logo */}
          <div className={cn(
            'flex items-center border-b border-sidebar-border shrink-0',
            sidebarCollapsed ? 'h-14 justify-center px-3' : 'h-14 gap-2.5 px-4'
          )}>
            <div className="flex h-7 w-7 items-center justify-center rounded bg-primary shrink-0">
              <Layers className="h-4 w-4 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-sidebar-foreground leading-tight truncate">
                  EHS Action Trail
                </div>
                <div className="text-[10px] text-sidebar-foreground/50 truncate">Midstream Compliance</div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
            {allNavItems.map(item => (
              <NavLink
                key={item.href}
                item={item}
                collapsed={sidebarCollapsed}
                active={isActive(item)}
                onNavigate={() => setMobileOpen(false)}
              />
            ))}
          </nav>

          {/* Collapse toggle */}
          <div className="border-t border-sidebar-border p-2 space-y-1">
            {!sidebarCollapsed && (
              <div className="mb-2 mx-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  Prototype — Mocked Data
                </span>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="flex items-center gap-2 w-full h-8 px-2 rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors text-xs"
            >
              {sidebarCollapsed
                ? <ChevronRight className="h-3.5 w-3.5 mx-auto" />
                : <><ChevronLeft className="h-3.5 w-3.5" /><span className="text-[12px]">Collapse</span></>
              }
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          {/* Header */}
          <header className="h-14 border-b border-border bg-card flex items-center gap-2 px-3 sm:px-4 shrink-0">
            <button
              className="lg:hidden p-1.5 rounded-md hover:bg-muted"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breadcrumbs */}
            <div className="hidden sm:flex items-center gap-1 text-sm flex-1 min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 ? (
                breadcrumbs.map((crumb, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <span className="text-muted-foreground/40">/</span>}
                    {crumb.href ? (
                      <Link href={crumb.href} className="text-muted-foreground hover:text-foreground transition-colors truncate max-w-[150px]">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-foreground font-medium truncate max-w-[200px]">{crumb.label}</span>
                    )}
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground text-xs">Midstream EHS Compliance</span>
              )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              {/* Search */}
              {roleWorkspace.navigation.includes('/search') && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.push('/search')}>
                        <Search className="h-4 w-4" />
                      </Button>
                    }
                  />
                  <TooltipContent className="text-xs">Global Search</TooltipContent>
                </Tooltip>
              )}

              {/* Create */}
              {createItems.length > 0 && <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button size="sm" className="h-8 gap-1.5 text-xs px-2.5">
                      <Plus className="h-3.5 w-3.5" />
                      Create
                      <ChevronDown className="h-3 w-3 opacity-60" />
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Create new</DropdownMenuLabel>
                  {createItems.map(item => (
                    <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)} className="gap-2 text-sm">
                      {item.icon} {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>}

              {/* Notifications */}
              {notificationCount > 0 && <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon" className="h-8 w-8 relative">
                      <Bell className="h-4 w-4" />
                      {notificationCount > 0 && (
                        <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
                      )}
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-72">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Alerts ({notificationCount} unread)
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <>
                      {overdueAlertCount > 0 && <DropdownMenuItem
                        className="justify-between gap-2 text-sm"
                        onClick={() => router.push('/corrective-actions?status=Overdue')}
                      >
                        <span className="flex-1 text-left">Overdue actions</span>
                        <span className="text-xs text-muted-foreground">{overdueAlertCount}</span>
                      </DropdownMenuItem>}
                      {pendingEvidenceCount > 0 && <DropdownMenuItem
                        className="justify-between gap-2 text-sm"
                        onClick={() => router.push('/evidence?status=Pending Review')}
                      >
                        <span className="flex-1 text-left">Evidence reviews pending</span>
                        <span className="text-xs text-muted-foreground">{pendingEvidenceCount}</span>
                      </DropdownMenuItem>}
                  </>
                </DropdownMenuContent>
              </DropdownMenu>}

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted transition-colors">
                      <UserAvatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
                      <div className="hidden md:block text-left">
                        <div className="text-xs font-medium leading-tight">{currentUser.name}</div>
                        <div className="text-[10px] text-muted-foreground leading-tight">{roleDisplayName(currentRole)}</div>
                      </div>
                      <ChevronDown className="h-3 w-3 text-muted-foreground hidden md:block" />
                    </button>
                  }
                />
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <div className="font-medium text-sm">{currentUser.name}</div>
                    <div className="text-[11px] text-muted-foreground font-normal">{currentUser.email}</div>
                    <div className="mt-1">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary border border-primary/20">
                        Viewing as {roleDisplayName(currentRole)}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => toast.info(`${currentUser.name} · ${currentRole} · ${currentUser.email}`)} className="gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-muted-foreground" /> View Profile
                  </DropdownMenuItem>
                  {hasCapability(currentRole, 'manageAdministration') && (
                    <DropdownMenuItem onClick={() => router.push('/admin/settings')} className="gap-2 text-sm">
                      <Settings className="h-3.5 w-3.5 text-muted-foreground" /> Settings
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/login')} className="gap-2 text-sm">
                    <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" /> Switch Role
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/login')} className="gap-2 text-sm text-muted-foreground">
                    <LogOut className="h-3.5 w-3.5" /> Return to Role Selection
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
      <Toaster position="bottom-right" />
    </TooltipProvider>
  );
}
