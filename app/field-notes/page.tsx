'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/AppShell';
import { RiskBadge } from '@/components/shared/Badges';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import {
  ClipboardList, Search, Plus, X, ArrowRight, Link2,
  AlertTriangle, MapPin, Building2, Calendar, Check, Wrench, Camera,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import type { RiskLevel, FieldNote } from '@/lib/types';
import { hasCapability } from '@/lib/permissions';

const RISK_FLAGS: RiskLevel[] = ['critical', 'high', 'medium', 'low'];

export default function FieldNotesPage() {
  const router = useRouter();
  const { fieldNotes, sites, psiGaps, currentUser, currentRole, addFieldNote } = useAppStore();
  const canReport = hasCapability(currentRole, 'reportObservation');
  const canAssign = hasCapability(currentRole, 'assignWork');

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | ''>('');
  const [siteFilter, setSiteFilter] = useState('');
  const [conversionFilter, setConversionFilter] = useState('');
  const [selectedNote, setSelectedNote] = useState<FieldNote | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);

  useEffect(() => {
    if (window.location.hash === '#new' && canReport) setShowNewForm(true);
    const itemId = new URLSearchParams(window.location.search).get('item');
    const item = fieldNotes.find(note => note.id === itemId);
    if (item) {
      setSelectedNote(item);
      setDrawerOpen(true);
    }
  }, [canReport, fieldNotes]);

  // New note form
  const [form, setForm] = useState({
    siteId: '', assetId: '', observation: '', fullDetails: '', riskFlag: '' as RiskLevel | '', linkedPSIGapId: '', mockPhotoUrl: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const filtered = fieldNotes.filter(n => {
    const matchRole = currentRole === 'Field Supervisor'
      ? n.submittedBy === currentUser.name
      : currentRole === 'EHS Manager'
        ? currentUser.assignedSites.includes(n.siteId)
        : true;
    const matchSearch = !search || [n.observation, n.id, n.submittedBy]
      .some(v => v.toLowerCase().includes(search.toLowerCase()));
    const matchRisk = !riskFilter || n.riskFlag === riskFilter;
    const matchSite = !siteFilter || n.siteId === siteFilter;
    const matchConv = !conversionFilter || n.conversionStatus === conversionFilter;
    return matchRole && matchSearch && matchRisk && matchSite && matchConv;
  });

  const selectedSite = sites.find(s => s.id === form.siteId);

  function updateForm(k: string, v: string) {
    setForm(f => ({ ...f, [k]: v }));
    setFormErrors(e => { const n = { ...e }; delete n[k]; return n; });
  }

  function validateForm() {
    const e: Record<string, string> = {};
    if (!form.siteId) e.siteId = 'Required';
    if (!form.observation.trim()) e.observation = 'Required';
    if (!form.riskFlag) e.riskFlag = 'Required';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validateForm()) return;
    addFieldNote({
      id: `FN-${Date.now()}`,
      siteId: form.siteId,
      assetId: form.assetId || '',
      observation: form.observation,
      fullDetails: form.fullDetails,
      riskFlag: form.riskFlag as RiskLevel,
      submittedBy: currentUser.name,
      timestamp: new Date().toISOString(),
      conversionStatus: 'None',
      linkedPSIGapId: form.linkedPSIGapId || undefined,
      mockPhotoUrl: form.mockPhotoUrl || undefined,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setShowNewForm(false);
      setForm({ siteId: '', assetId: '', observation: '', fullDetails: '', riskFlag: '', linkedPSIGapId: '', mockPhotoUrl: '' });
    }, 1500);
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Field Notes' }]}>
      <div className="p-6 max-w-[1200px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold">Field Notes</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Capture field observations, tag risk levels, and promote findings to PSI gaps or corrective actions.
            </p>
          </div>
          {canReport && (
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setShowNewForm(true)}>
              <Plus className="h-3.5 w-3.5" /> Report Observation
            </Button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search notes…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
          {[
            { value: riskFilter, onChange: (v: string) => setRiskFilter(v as RiskLevel | ''), placeholder: 'All Risk Flags', options: RISK_FLAGS.map(r => ({ value: r, label: r })) },
            { value: siteFilter, onChange: (v: string) => setSiteFilter(v), placeholder: 'All Sites', options: sites.map(s => ({ value: s.id, label: s.siteCode })) },
            { value: conversionFilter, onChange: (v: string) => setConversionFilter(v), placeholder: 'Any Status', options: ['None', 'Linked', 'Converted to Gap', 'Converted to Action'].map(v => ({ value: v, label: v })) },
          ].map((f, i) => (
            <select key={i} value={f.value} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => f.onChange(e.target.value)}
              className="h-8 text-xs px-2.5 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="">{f.placeholder}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">{filtered.length} note{filtered.length !== 1 ? 's' : ''}</p>

        {/* Notes grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(note => {
            const site = sites.find(s => s.id === note.siteId);
            const linkedGap = psiGaps.find(g => g.id === note.linkedPSIGapId);
            return (
              <div key={note.id}
                className="bg-card border border-border rounded-xl p-4 hover:shadow-md transition-all duration-150 cursor-pointer hover:border-primary/30"
                onClick={() => { setSelectedNote(note); setDrawerOpen(true); }}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] text-muted-foreground">{note.id}</span>
                    <RiskBadge level={note.riskFlag} />
                    {note.conversionStatus !== 'None' && (
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded border font-medium',
                        note.conversionStatus === 'Linked' ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400' :
                        note.conversionStatus === 'Converted to Gap' ? 'bg-violet-50 text-violet-700 border-violet-200' :
                        'bg-muted text-muted-foreground border-border')}>
                        {note.conversionStatus}
                      </span>
                    )}
                  </div>
                </div>

                {/* Observation */}
                <p className="text-sm font-medium text-foreground leading-snug mb-3 line-clamp-2">{note.observation}</p>

                {/* Meta */}
                <div className="space-y-1 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span>{site?.siteCode} — {site?.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <UserAvatar name={note.submittedBy} size="xs" />
                    <span>{note.submittedBy} · {formatDistanceToNow(new Date(note.timestamp), { addSuffix: true })}</span>
                  </div>
                  {linkedGap && (
                    <div className="flex items-center gap-1.5 text-primary">
                      <Link2 className="h-3 w-3 shrink-0" />
                      <span>Linked to {linkedGap.id}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 bg-card border border-border rounded-xl">
            <ClipboardList className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="font-medium mb-1">No field notes found</p>
            <p className="text-sm text-muted-foreground mb-4">No observations match the current view.</p>
            {canReport && <Button size="sm" onClick={() => setShowNewForm(true)} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Report Observation
            </Button>}
          </div>
        )}
      </div>

      {/* Detail drawer */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent className="w-full sm:max-w-lg max-h-[calc(100vh-3.5rem)] overflow-y-auto p-4">
          {selectedNote && (() => {
            const site = sites.find(s => s.id === selectedNote.siteId);
            const linkedGap = psiGaps.find(g => g.id === selectedNote.linkedPSIGapId);
            const asset = site?.assets.find(a => a.id === selectedNote.assetId);
            return (
              <>
                <SheetHeader className="pb-4">
                  <SheetTitle className="text-base">{selectedNote.id}</SheetTitle>
                  <SheetDescription className="text-xs">{format(new Date(selectedNote.timestamp), 'MMMM d, yyyy h:mm a')}</SheetDescription>
                </SheetHeader>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <RiskBadge level={selectedNote.riskFlag} />
                    <span className="text-[11px] px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">{selectedNote.conversionStatus}</span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Observation</p>
                    <p className="text-sm font-medium">{selectedNote.observation}</p>
                  </div>
                  {selectedNote.fullDetails && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Full Details</p>
                      <p className="text-sm leading-relaxed">{selectedNote.fullDetails}</p>
                    </div>
                  )}
                  {selectedNote.mockPhotoUrl && <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3"><div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Camera className="h-5 w-5" /></div><div><p className="text-xs font-medium">Supporting field photo</p><p className="text-[11px] text-muted-foreground">{selectedNote.mockPhotoUrl}</p></div></div>}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {[
                      { label: 'Site', value: site?.name },
                      { label: 'Asset', value: asset?.name || '—' },
                      { label: 'Submitted By', value: selectedNote.submittedBy },
                    ].map(r => (
                      <div key={r.label}>
                        <p className="text-muted-foreground">{r.label}</p>
                        <p className="font-medium mt-0.5">{r.value}</p>
                      </div>
                    ))}
                  </div>
                  {linkedGap && (
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 dark:bg-blue-950 dark:border-blue-800">
                      <p className="text-[11px] text-blue-600 dark:text-blue-400 mb-0.5 font-medium">Linked PSI Gap</p>
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">{linkedGap.id}</p>
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">{linkedGap.title}</p>
                    </div>
                  )}
                  <div className="flex gap-2 flex-wrap pt-2">
                    {canAssign && !linkedGap && (
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 flex-1" onClick={() => { setDrawerOpen(false); router.push(`/psi-gaps/new?note=${selectedNote.id}&title=${encodeURIComponent(selectedNote.observation)}&site=${selectedNote.siteId}`); }}>
                        <ArrowRight className="h-3.5 w-3.5" /> Promote to PSI Gap
                      </Button>
                    )}
                    {linkedGap && (
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 flex-1" onClick={() => { setDrawerOpen(false); router.push(`/psi-gaps/${linkedGap.id}`); }}>
                        <Link2 className="h-3.5 w-3.5" /> View Linked Gap
                      </Button>
                    )}
                    {canAssign && <Button size="sm" className="h-8 text-xs gap-1.5 flex-1" onClick={() => { setDrawerOpen(false); router.push(`/corrective-actions/new?note=${selectedNote.id}&title=${encodeURIComponent(selectedNote.observation)}&site=${selectedNote.siteId}`); }}>
                      <Wrench className="h-3.5 w-3.5" /> Convert to Corrective Action
                    </Button>}
                  </div>
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>

      {/* New note dialog */}
      <Dialog open={canReport && showNewForm} onOpenChange={setShowNewForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">Add Field Note</DialogTitle>
            <DialogDescription className="text-xs">Record an observation from the field. You can promote this to a PSI gap later.</DialogDescription>
          </DialogHeader>
          {submitted ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <Check className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="font-medium">Field note saved</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Site <span className="text-red-500">*</span></Label>
                  <select value={form.siteId} onChange={e => updateForm('siteId', e.target.value)}
                    className={cn('w-full h-8 text-xs px-2 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', formErrors.siteId && 'border-red-400')}>
                    <option value="">Select site…</option>
                    {sites.filter(s => currentUser.assignedSites.includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.siteCode}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Risk Flag <span className="text-red-500">*</span></Label>
                  <select value={form.riskFlag} onChange={e => updateForm('riskFlag', e.target.value)}
                    className={cn('w-full h-8 text-xs px-2 rounded-md border border-input bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-ring', formErrors.riskFlag && 'border-red-400')}>
                    <option value="">Select risk…</option>
                    {RISK_FLAGS.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Observation <span className="text-red-500">*</span></Label>
                <Input placeholder="Brief summary of what was observed" value={form.observation} onChange={e => updateForm('observation', e.target.value)} className={cn('h-8 text-sm', formErrors.observation && 'border-red-400')} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Full Details</Label>
                <Textarea placeholder="Provide more context, location details, and recommended actions…" value={form.fullDetails} onChange={e => updateForm('fullDetails', e.target.value)} className="min-h-[80px] text-sm resize-none" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Supporting Photo</Label>
                <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => updateForm('mockPhotoUrl', form.mockPhotoUrl ? '' : 'Field_Observation_Photo.jpg')}>
                  <Camera className="h-3.5 w-3.5" /> {form.mockPhotoUrl ? 'Remove Mock Photo' : 'Attach Mock Photo'}
                </Button>
                {form.mockPhotoUrl && <p className="text-[11px] text-muted-foreground">{form.mockPhotoUrl}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setShowNewForm(false)}>Cancel</Button>
                <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleSubmit}>
                  <ClipboardList className="h-3.5 w-3.5" /> Save Note
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
