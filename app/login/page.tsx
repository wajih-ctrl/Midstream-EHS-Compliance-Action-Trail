'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { MOCK_USERS } from '@/lib/mock-data';
import type { UserRole } from '@/lib/types';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleSlash2,
  ClipboardList,
  FileSearch,
  Layers,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCog,
  Wrench,
  Eye,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { roleDisplayName } from '@/lib/permissions';

const roleConfig: Record<UserRole, {
  icon: LucideIcon;
  color: string;
  selectedClass: string;
  description: string;
  capabilities: string[];
  restrictions?: string;
}> = {
  'Compliance Manager': {
    icon: ShieldCheck,
    color: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    selectedClass: 'border-indigo-500 bg-indigo-50/70 ring-indigo-500/20',
    description: 'Reviews auditor recommendations, makes the final evidence decision, reopens items when needed, and closes PSI gaps.',
    capabilities: ['Review auditor recommendations', 'Approve or reject evidence', 'Reopen items when needed', 'Close PSI gaps'],
  },
  'EHS Manager': {
    icon: ClipboardList,
    color: 'text-teal-700 bg-teal-50 border-teal-100',
    selectedClass: 'border-teal-500 bg-teal-50/70 ring-teal-500/20',
    description: 'Reviews field observations, creates corrective actions, assigns owners, sets priorities and deadlines, and monitors progress.',
    capabilities: ['Review observations', 'Create corrective actions', 'Assign owners, priorities, and deadlines', 'Monitor progress and overdue work'],
    restrictions: 'Approve evidence or close PSI gaps',
  },
  'Field Supervisor': {
    icon: Eye,
    color: 'text-amber-700 bg-amber-50 border-amber-100',
    selectedClass: 'border-amber-500 bg-amber-50/70 ring-amber-500/20',
    description: 'Reports field observations, risks, notes, and supporting photos, then views submitted items and their status.',
    capabilities: ['Report observations and risks', 'Add notes and supporting photos', 'View submitted items', 'Track review and workflow status'],
    restrictions: 'Assign actions, approve evidence, or close PSI gaps',
  },
  'Operations Manager': {
    icon: Wrench,
    color: 'text-blue-700 bg-blue-50 border-blue-100',
    selectedClass: 'border-blue-500 bg-blue-50/70 ring-blue-500/20',
    description: 'Views and completes assigned actions, updates progress, adds notes, uploads evidence, and submits work for review.',
    capabilities: ['View and complete assigned actions', 'Update progress and add notes', 'Upload supporting evidence', 'Submit work for review'],
    restrictions: 'Assign actions, approve evidence, or close PSI gaps',
  },
  'Auditor / Reviewer': {
    icon: FileSearch,
    color: 'text-purple-700 bg-purple-50 border-purple-100',
    selectedClass: 'border-purple-500 bg-purple-50/70 ring-purple-500/20',
    description: 'Reviews findings and evidence, adds comments, and recommends approval or rejection to the Compliance Manager.',
    capabilities: ['Review findings and evidence', 'Add reviewer comments', 'Recommend approval', 'Recommend rejection'],
    restrictions: 'Edit corrective actions or make the final closeout decision',
  },
  'Admin': {
    icon: UserCog,
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    selectedClass: 'border-slate-500 bg-slate-100/80 ring-slate-500/20',
    description: 'Manages users, roles, sites, assets, categories, statuses, evidence types, settings, and demo data.',
    capabilities: ['Manage users and roles', 'Manage sites and assets', 'Configure categories, statuses, and evidence types', 'Manage settings and demo data'],
    restrictions: 'Perform operational approvals or closeouts',
  },
};

const workflowSteps = [
  { role: 'Field Supervisor', label: 'Reports', icon: Upload },
  { role: 'EHS Manager', label: 'Assigns', icon: ClipboardList },
  { role: 'Operations Manager', label: 'Completes', icon: Wrench },
  { role: 'Auditor / Reviewer', label: 'Reviews', icon: FileSearch },
  { role: 'Compliance Manager', label: 'Closes', icon: ShieldCheck },
];

export default function LoginPage() {
  const router = useRouter();
  const setRole = useAppStore(s => s.setRole);
  const [selected, setSelected] = useState<UserRole | null>(null);
  const [entering, setEntering] = useState(false);

  const selectedUser = selected ? MOCK_USERS.find(user => user.role === selected) : null;

  const handleEnter = async () => {
    if (!selected) return;
    setEntering(true);
    setRole(selected);
    await new Promise(r => setTimeout(r, 300));
    router.push('/dashboard');
  };

  return (
    <main className="min-h-screen bg-[#f5f7f8] text-slate-950">
      <header className="border-b border-slate-200 bg-white/90">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950">
              <Layers className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">EHS Action Trail</p>
              <p className="text-xs text-slate-500">Midstream compliance prototype</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            Demo Environment &ndash; Dummy Data Only
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[320px_1fr] lg:py-7">
        <aside className="order-2 rounded-lg border border-slate-200 bg-slate-950 p-5 text-white shadow-sm lg:order-1">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Building2 className="h-4 w-4 text-cyan-300" />
            Demo Workflow
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Follow the same compliance thread from field observation through action ownership, evidence review, and final PSI closeout.
          </p>
          <div className="mt-5 space-y-3">
            {workflowSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.role} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/10">
                    <Icon className="h-4 w-4 text-cyan-200" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{index + 1}. {step.role}</p>
                    <p className="text-xs text-slate-400">{step.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400">
            Administrator is reserved for users, settings, sites, assets, and demo data controls.
          </div>
        </aside>

        <section className="order-1 space-y-5 lg:order-2">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase text-slate-500">Role-based demo access</p>
              <h1 className="mt-2 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">Choose Your Demo Role</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Select a role before entering the platform. Each role opens a different workflow, responsibility set, and perspective on the same EHS compliance data.
              </p>
            </div>
            {selected && selectedUser && (
              <Button onClick={handleEnter} disabled={entering} className="h-10 shrink-0 gap-2 rounded-lg px-4 text-sm">
                {entering ? 'Opening workspace...' : `Continue as ${roleDisplayName(selected)}`}
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {MOCK_USERS.map(user => {
              const config = roleConfig[user.role];
              const Icon = config.icon;
              const isSelected = selected === user.role;

              return (
                <article
                  key={user.id}
                  onClick={() => setSelected(user.role)}
                  className={cn(
                    'relative flex min-h-[390px] cursor-pointer flex-col rounded-lg border bg-white p-5 text-left shadow-sm transition-all duration-150',
                    isSelected ? cn('ring-4', config.selectedClass) : 'border-slate-200 hover:border-slate-300 hover:shadow-md',
                  )}
                >
                  {isSelected && (
                    <div className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-white">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  )}

                  <div className="flex items-start gap-3 pr-8">
                    <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border', config.color)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight text-slate-950">{roleDisplayName(user.role)}</p>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <UserAvatar name={user.name} size="xs" />
                        <span>{user.name}</span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600">{config.description}</p>

                  <p className="mt-4 text-[11px] font-semibold uppercase text-slate-500">What this role can do</p>
                  <ul className="mt-2.5 grid gap-2.5 text-xs text-slate-600">
                    {config.capabilities.map(capability => (
                      <li key={capability} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{capability}</span>
                      </li>
                    ))}
                  </ul>

                  {config.restrictions && (
                    <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
                      <CircleSlash2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <p><span className="font-semibold text-slate-700">Not permitted:</span> {config.restrictions}</p>
                    </div>
                  )}

                  <Button
                    type="button"
                    variant={isSelected ? 'secondary' : 'outline'}
                    className="mt-auto h-9 w-full gap-2 rounded-lg text-xs"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelected(user.role);
                    }}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Selected
                      </>
                    ) : (
                      <>
                        Select Role <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </article>
              );
            })}
          </div>

          {selected && selectedUser && (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <UserAvatar name={selectedUser.name} size="md" />
                <div>
                  <p className="text-sm font-semibold text-slate-950">{selectedUser.name}</p>
                  <p className="text-xs text-slate-500">Selected demo role: {roleDisplayName(selected)}</p>
                </div>
              </div>
              <Button onClick={handleEnter} disabled={entering} className="h-10 gap-2 rounded-lg text-sm">
                {entering ? 'Opening workspace...' : `Continue as ${roleDisplayName(selected)}`}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
