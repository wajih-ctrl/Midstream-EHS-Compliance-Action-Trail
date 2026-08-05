'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Settings, RefreshCw, CheckCircle2, AlertTriangle,
  Bell, Shield, Palette, Database, Info, Tags, Plus, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const SETTING_SECTIONS = [
  {
    id: 'general',
    title: 'General Settings',
    icon: <Settings className="h-4 w-4" />,
    fields: [
      { label: 'Platform Name', value: 'EHS Action Trail — Midstream Compliance', type: 'text' },
      { label: 'Organization', value: 'Midstream Operations Corp.', type: 'text' },
      { label: 'Environment', value: 'Prototype (Read-only)', type: 'text', readOnly: true },
    ],
  },
  {
    id: 'compliance',
    title: 'Compliance Defaults',
    icon: <Shield className="h-4 w-4" />,
    fields: [
      { label: 'Default Gap Due Days', value: '90', type: 'number' },
      { label: 'Escalation Threshold (days)', value: '14', type: 'number' },
      { label: 'Evidence Review SLA (days)', value: '7', type: 'number' },
      { label: 'Auto-Overdue Window (days)', value: '0', type: 'number' },
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: <Bell className="h-4 w-4" />,
    toggles: [
      { label: 'Email alerts for overdue items', enabled: true },
      { label: 'Alert on escalation', enabled: true },
      { label: 'Evidence approval notifications', enabled: true },
      { label: 'Daily digest summary', enabled: false },
      { label: 'Weekly compliance report', enabled: false },
    ],
  },
];

type TaxonomyKey = 'categories' | 'statuses' | 'risks' | 'evidence';

export default function AdminSettingsPage() {
  const router = useRouter();
  const { resetMockData } = useAppStore();
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [taxonomyDraft, setTaxonomyDraft] = useState('');
  const [taxonomyKey, setTaxonomyKey] = useState<TaxonomyKey>('categories');
  const [taxonomies, setTaxonomies] = useState({
    categories: ['Process Safety Information','Mechanical Integrity','Operating Procedures','Management of Change'],
    statuses: ['Open','Assigned','In Progress','Evidence Pending','Under Review','Closed'],
    risks: ['Critical','High','Medium','Low'],
    evidence: ['Photo','Document','Engineer Sign-Off','Updated Drawing','Field Verification'],
  });

  function handleReset() {
    setResetting(true);
    setTimeout(() => {
      if (resetMockData) resetMockData();
      setResetting(false);
      setResetDone(true);
      toast.success('Mock data reset to defaults');
      setTimeout(() => setResetDone(false), 3000);
    }, 1500);
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Settings' }]}>
      <div className="p-6 max-w-2xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl font-bold">System Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure platform-wide defaults, notification preferences, and compliance thresholds.
          </p>
        </div>

        {SETTING_SECTIONS.map(section => (
          <Card key={section.id}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <span className="text-muted-foreground">{section.icon}</span>
                {section.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {section.fields?.map(field => (
                <div key={field.label}>
                  <Label className="text-xs text-muted-foreground mb-1 block">{field.label}</Label>
                  <Input
                    type={field.type}
                    defaultValue={field.value}
                    readOnly={field.readOnly}
                    className={cn('h-9 text-sm', field.readOnly && 'opacity-60 cursor-not-allowed bg-muted')}
                  />
                </div>
              ))}
              {section.toggles?.map(t => {
                const key = t.label;
                const enabled = key in toggles ? toggles[key] : t.enabled;
                return (
                  <div key={t.label} className="flex items-center justify-between py-1.5">
                    <Label className="text-sm cursor-pointer">{t.label}</Label>
                    <button
                      onClick={() => setToggles(prev => ({ ...prev, [key]: !enabled }))}
                      className={cn(
                        'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
                        enabled ? 'bg-primary' : 'bg-muted',
                      )}>
                      <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                        enabled ? 'translate-x-4' : 'translate-x-0.5')} />
                    </button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}

        <Card id="taxonomies">
          <CardHeader><CardTitle className="text-sm font-semibold flex items-center gap-2"><Tags className="h-4 w-4"/>Reference Data & Taxonomies</CardTitle><CardDescription className="text-xs">Manage requirement categories, statuses, risk levels, and evidence types for the mocked workflow.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            {(Object.entries(taxonomies) as Array<[TaxonomyKey, string[]]>).map(([key, values]) => <div key={key}><Label className="text-xs capitalize">{key === 'evidence' ? 'Evidence types' : key}</Label><div className="mt-2 flex flex-wrap gap-1.5">{values.map(value => <span key={value} className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2 py-1 text-xs">{value}<button aria-label={`Remove ${value}`} onClick={() => setTaxonomies(previous => ({ ...previous, [key]: previous[key].filter(item => item !== value) }))}><X className="h-3 w-3" /></button></span>)}</div></div>)}
            <div className="grid gap-2 border-t pt-3 sm:grid-cols-[150px_1fr_auto]">
              <select aria-label="Reference data type" value={taxonomyKey} onChange={event => setTaxonomyKey(event.target.value as TaxonomyKey)} className="h-9 rounded-md border bg-background px-3 text-sm"><option value="categories">Category</option><option value="statuses">Status</option><option value="risks">Risk level</option><option value="evidence">Evidence type</option></select>
              <Input placeholder={`Add ${taxonomyKey === 'evidence' ? 'evidence type' : taxonomyKey.slice(0, -1)}`} value={taxonomyDraft} onChange={event => setTaxonomyDraft(event.target.value)} />
              <Button variant="outline" disabled={!taxonomyDraft.trim()} onClick={() => { setTaxonomies(previous => ({ ...previous, [taxonomyKey]: [...previous[taxonomyKey], taxonomyDraft.trim()] })); setTaxonomyDraft(''); }}><Plus className="mr-1 h-4 w-4" />Add</Button>
            </div>
          </CardContent>
        </Card>

        {/* Save row */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Changes saved locally in this prototype session only.</p>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => toast.success('Settings saved (prototype only)')}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Save Settings
          </Button>
        </div>

        {/* Danger zone */}
        <Card id="data" className="border-red-200 dark:border-red-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-red-700 dark:text-red-400 flex items-center gap-2">
              <Database className="h-4 w-4" /> Data Management
            </CardTitle>
            <CardDescription className="text-xs">Reset or reinitialize prototype mock data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950 dark:border-amber-800 flex items-start gap-2">
              <Info className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Resetting will restore all mock PSI gaps, corrective actions, evidence, and field notes to their default state. This does not affect any real system data.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5 border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
              onClick={handleReset}
              disabled={resetting}>
              {resetting ? (
                <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Resetting…</>
              ) : resetDone ? (
                <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Reset Complete</>
              ) : (
                <><RefreshCw className="h-3.5 w-3.5" /> Reset Mock Data to Defaults</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
