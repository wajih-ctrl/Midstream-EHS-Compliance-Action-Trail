'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { MOCK_USERS } from '@/lib/mock-data';
import type { UserRole } from '@/lib/types';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Layers, ChevronRight, ShieldCheck, FileSearch, ClipboardList, Wrench, UserCog, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

const roleConfig: Record<UserRole, {
  icon: React.ReactNode;
  color: string;
  borderColor: string;
  description: string;
  capabilities: string[];
}> = {
  'Compliance Manager': {
    icon: <ShieldCheck className="h-5 w-5" />,
    color: 'text-indigo-600 bg-indigo-50',
    borderColor: 'border-indigo-200 hover:border-indigo-400',
    description: 'Review PSI gaps, approve or reject closeout evidence, monitor compliance deadlines, and close verified gaps.',
    capabilities: ['Review & approve evidence', 'Close PSI gaps', 'Monitor compliance deadlines', 'Review full action trails'],
  },
  'EHS Manager': {
    icon: <ClipboardList className="h-5 w-5" />,
    color: 'text-teal-600 bg-teal-50',
    borderColor: 'border-teal-200 hover:border-teal-400',
    description: 'Track safety issues, assign owners, create corrective actions, escalate high-risk gaps, and monitor overdue items.',
    capabilities: ['Assign ownership', 'Create corrective actions', 'Escalate high-risk items', 'Monitor overdue actions'],
  },
  'Field Supervisor': {
    icon: <Eye className="h-5 w-5" />,
    color: 'text-amber-600 bg-amber-50',
    borderColor: 'border-amber-200 hover:border-amber-400',
    description: 'Submit field notes, add observations, flag risks, link notes to PSI gaps, and convert observations into corrective actions.',
    capabilities: ['Submit field notes', 'Add mock photos', 'Link notes to PSI gaps', 'Convert notes to actions'],
  },
  'Operations Manager': {
    icon: <Wrench className="h-5 w-5" />,
    color: 'text-blue-600 bg-blue-50',
    borderColor: 'border-blue-200 hover:border-blue-400',
    description: 'Own assigned corrective actions, update progress, upload evidence, and request compliance reviews.',
    capabilities: ['Update action progress', 'Upload evidence', 'Request compliance review', 'Track due dates'],
  },
  'Auditor / Reviewer': {
    icon: <FileSearch className="h-5 w-5" />,
    color: 'text-purple-600 bg-purple-50',
    borderColor: 'border-purple-200 hover:border-purple-400',
    description: 'Review audit findings, view linked PSI gaps, review supporting evidence, and approve or reject submitted proof.',
    capabilities: ['Review audit findings', 'View linked records', 'Approve or reject evidence', 'Review closeout trails'],
  },
  'Admin': {
    icon: <UserCog className="h-5 w-5" />,
    color: 'text-slate-600 bg-slate-100',
    borderColor: 'border-slate-200 hover:border-slate-400',
    description: 'Manage users, roles, sites, assets, taxonomies, and system settings for the prototype environment.',
    capabilities: ['Manage users & roles', 'Manage sites & assets', 'Configure taxonomies', 'Reset mock data'],
  },
};

export default function LoginPage() {
  const router = useRouter();
  const setRole = useAppStore(s => s.setRole);
  const [selected, setSelected] = useState<UserRole | null>(null);
  const [entering, setEntering] = useState(false);

  const handleEnter = async (role: UserRole) => {
    setEntering(true);
    setRole(role);
    await new Promise(r => setTimeout(r, 400));
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4">
      {/* Header */}
      <div className="text-center mb-8 max-w-xl">
        <div className="flex items-center justify-center gap-2.5 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Layers className="h-5 w-5 text-white" />
          </div>
          <div className="text-left">
            <h1 className="text-xl font-bold text-white leading-tight">EHS Action Trail</h1>
            <p className="text-sm text-slate-400">Midstream Compliance Platform</p>
          </div>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed">
          One connected compliance trail — from issue identification through verified closeout.
        </p>
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
          Prototype Environment — All data is mocked
        </div>
      </div>

      {/* Role cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl">
        {MOCK_USERS.map(user => {
          const config = roleConfig[user.role];
          const isSelected = selected === user.role;
          return (
            <div
              key={user.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(user.role)}
              onKeyDown={(e) => e.key === 'Enter' && setSelected(user.role)}
              className={cn(
                'text-left bg-white rounded-xl border-2 p-5 transition-all duration-150 shadow-sm hover:shadow-md cursor-pointer',
                config.borderColor,
                isSelected ? 'ring-2 ring-primary ring-offset-2 shadow-md' : ''
              )}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className={cn('p-2 rounded-lg shrink-0', config.color)}>
                  {config.icon}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 text-sm leading-tight">{user.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{user.role}</div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-3">{config.description}</p>

              <ul className="space-y-1 mb-4">
                {config.capabilities.map(cap => (
                  <li key={cap} className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="h-1 w-1 rounded-full bg-slate-400 shrink-0" />
                    {cap}
                  </li>
                ))}
              </ul>

              {isSelected ? (
                <Button
                  className="w-full h-8 text-xs gap-1.5"
                  onClick={(e) => { e.stopPropagation(); handleEnter(user.role); }}
                  disabled={entering}
                >
                  {entering ? 'Entering...' : `Enter as ${user.role.split(' ')[0]}`}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <div className="h-8 flex items-center text-xs text-slate-400 font-medium">
                  Click to select
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-slate-500 text-center max-w-sm">
        No authentication required. All records, users, files, exports, and notifications are simulated. No real data is stored or transmitted.
      </p>
    </div>
  );
}
