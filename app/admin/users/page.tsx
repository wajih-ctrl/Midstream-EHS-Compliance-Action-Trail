'use client';

import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  Users, Search, CheckCircle2, AlertTriangle, Plus, Download,
  ShieldCheck, ClipboardList, Eye, Wrench, FileSearch, UserCog,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import type { UserRole } from '@/lib/types';
import { downloadCsv } from '@/lib/export';

const ROLE_ICONS: Record<UserRole, React.ReactNode> = {
  'Compliance Manager': <ShieldCheck className="h-3.5 w-3.5" />,
  'EHS Manager': <ClipboardList className="h-3.5 w-3.5" />,
  'Field Supervisor': <Eye className="h-3.5 w-3.5" />,
  'Operations Manager': <Wrench className="h-3.5 w-3.5" />,
  'Auditor / Reviewer': <FileSearch className="h-3.5 w-3.5" />,
  'Admin': <UserCog className="h-3.5 w-3.5" />,
};

const ROLE_COLORS: Record<UserRole, string> = {
  'Compliance Manager': 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950',
  'EHS Manager': 'text-teal-600 bg-teal-50 dark:bg-teal-950',
  'Field Supervisor': 'text-amber-600 bg-amber-50 dark:bg-amber-950',
  'Operations Manager': 'text-blue-600 bg-blue-50 dark:bg-blue-950',
  'Auditor / Reviewer': 'text-purple-600 bg-purple-50 dark:bg-purple-950',
  'Admin': 'text-slate-600 bg-slate-100 dark:bg-slate-800',
};

export default function AdminUsersPage() {
  const { sites, users, addUser, updateUser } = useAppStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [addOpen, setAddOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Operations Manager' as UserRole, siteId: '' });

  const filtered = users.filter(u => {
    const matchSearch = !search || [u.name, u.email, u.role].some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <AppShell breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Users' }]}>
      <div className="p-6 max-w-[1100px] mx-auto space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">User Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              View and manage system users, roles, and site access.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={() => downloadCsv('users', filtered.map(u => ({ Name: u.name, Email: u.email, Role: u.role, Sites: u.assignedSites, OpenItems: u.openItems, Status: u.status })))}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add User
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          <select value={roleFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRoleFilter(e.target.value as UserRole | '')}
            className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option value="">All Roles</option>
            {(['Compliance Manager', 'EHS Manager', 'Field Supervisor', 'Operations Manager', 'Auditor / Reviewer', 'Admin'] as UserRole[])
              .map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} users</p>

        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {['User', 'Role', 'Assigned Sites', 'Open Items', 'Last Active', 'Status'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-muted-foreground font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const assignedSites = sites.filter(s => u.assignedSites.includes(s.id));
                  return (
                    <tr key={u.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar name={u.name} size="sm" />
                          <div>
                            <p className="font-medium text-foreground">{u.name}</p>
                            <p className="text-[10px] text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select aria-label={`Role for ${u.name}`} value={u.role} onChange={event => updateUser(u.id, { role: event.target.value as UserRole })} className={cn('h-7 rounded-md border border-transparent px-2 text-[11px] font-medium', ROLE_COLORS[u.role])}>
                          {(['Compliance Manager', 'EHS Manager', 'Field Supervisor', 'Operations Manager', 'Auditor / Reviewer', 'Admin'] as UserRole[]).map(role => <option key={role} value={role}>{role === 'Admin' ? 'Administrator' : role}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {assignedSites.slice(0, 3).map(s => (
                            <span key={s.id} className="text-[10px] px-1.5 py-0.5 rounded bg-muted border border-border">{s.siteCode}</span>
                          ))}
                          {assignedSites.length > 3 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted border border-border">+{assignedSites.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('font-medium', u.openItems > 0 ? 'text-amber-600' : 'text-muted-foreground')}>
                          {u.openItems}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {format(new Date(u.lastActive), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => updateUser(u.id, { status: u.status === 'Active' ? 'Inactive' : 'Active' })} className={cn('inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded border',
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 border-slate-200')}>
                          {u.status === 'Active' ? <CheckCircle2 className="h-2.5 w-2.5" /> : <AlertTriangle className="h-2.5 w-2.5" />}
                          {u.status}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-muted-foreground text-xs">No users match current filters</div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 dark:bg-amber-950 dark:border-amber-800">
          <p className="text-xs text-amber-700 dark:text-amber-300">
            <strong>Prototype note:</strong> User changes are stored only in this mocked browser session.
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}><DialogContent><DialogHeader><DialogTitle>Add Mock User</DialogTitle><DialogDescription>Create a role assignment for this prototype session.</DialogDescription></DialogHeader><div className="space-y-3"><div><Label>Name</Label><Input value={newUser.name} onChange={e=>setNewUser({...newUser,name:e.target.value})}/></div><div><Label>Email</Label><Input type="email" value={newUser.email} onChange={e=>setNewUser({...newUser,email:e.target.value})}/></div><div><Label>Role</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={newUser.role} onChange={e=>setNewUser({...newUser,role:e.target.value as UserRole})}>{Object.keys(ROLE_ICONS).map(role=><option key={role}>{role}</option>)}</select></div><div><Label>Assigned site</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={newUser.siteId} onChange={e=>setNewUser({...newUser,siteId:e.target.value})}><option value="">All sites</option>{sites.map(site=><option key={site.id} value={site.id}>{site.siteCode} - {site.name}</option>)}</select></div><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setAddOpen(false)}>Cancel</Button><Button disabled={!newUser.name||!newUser.email} onClick={()=>{addUser({id:`user-${Date.now()}`,name:newUser.name,email:newUser.email,role:newUser.role,assignedSites:newUser.siteId?[newUser.siteId]:sites.map(s=>s.id),openItems:0,status:'Active',lastActive:new Date().toISOString(),avatarInitials:newUser.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase(),avatarColor:'bg-primary'});setAddOpen(false);setNewUser({name:'',email:'',role:'Operations Manager',siteId:''});}}>Add User</Button></div></div></DialogContent></Dialog>
      </div>
    </AppShell>
  );
}
