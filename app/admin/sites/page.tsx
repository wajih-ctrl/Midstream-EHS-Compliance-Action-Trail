'use client';

import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useAppStore } from '@/lib/store';
import type { RiskLevel, SiteType } from '@/lib/types';
import { Building2, MapPin, Plus } from 'lucide-react';

const SITE_TYPES: SiteType[] = ['Compressor Station', 'Transmission Pipeline', 'Metering Station', 'Pump Station', 'Tank Battery'];
const RISK_LEVELS: RiskLevel[] = ['low', 'medium', 'high', 'critical'];

export default function AdminSitesPage() {
  const { sites, users, addSite, addAsset } = useAppStore();
  const [siteOpen, setSiteOpen] = useState(false);
  const [assetSiteId, setAssetSiteId] = useState('');
  const [error, setError] = useState('');
  const [siteForm, setSiteForm] = useState({
    name: '', siteCode: '', location: '', region: 'Permian Basin', siteType: 'Compressor Station' as SiteType,
    risk: 'medium' as RiskLevel, manager: '', assetName: '', assetCode: '', assetType: 'Compressor', equipmentSystem: 'Compression',
  });
  const [assetForm, setAssetForm] = useState({ name: '', code: '', assetType: 'Compressor', equipmentSystem: 'Compression', risk: 'medium' as RiskLevel });

  const updateSite = (key: string, value: string) => setSiteForm(previous => ({ ...previous, [key]: value }));
  const updateAsset = (key: string, value: string) => setAssetForm(previous => ({ ...previous, [key]: value }));

  function submitSite() {
    if (!siteForm.name || !siteForm.siteCode || !siteForm.location || !siteForm.manager) {
      setError('Site name, code, location, and manager are required.');
      return;
    }
    const id = `site-${Date.now()}`;
    addSite({
      id, name: siteForm.name, siteCode: siteForm.siteCode, location: siteForm.location, region: siteForm.region,
      siteType: siteForm.siteType, operationalStatus: 'Active', overallRiskLevel: siteForm.risk,
      openPSIGapCount: 0, openCorrectiveActionCount: 0, linkedAuditFindingCount: 0, pendingEvidenceCount: 0,
      responsibleManager: siteForm.manager, lastInspectionDate: new Date().toISOString().slice(0, 10),
      lastUpdated: new Date().toISOString(),
      assets: siteForm.assetName ? [{
        id: `asset-${Date.now()}`, name: siteForm.assetName, code: siteForm.assetCode || 'NEW-01', siteId: id,
        assetType: siteForm.assetType, equipmentSystem: siteForm.equipmentSystem, operationalStatus: 'Active',
        riskLevel: siteForm.risk, openGapCount: 0, linkedActionCount: 0, lastVerificationDate: new Date().toISOString().slice(0, 10),
      }] : [],
    });
    setSiteOpen(false);
    setError('');
  }

  function submitAsset() {
    if (!assetSiteId || !assetForm.name || !assetForm.code) {
      setError('Asset name and code are required.');
      return;
    }
    addAsset(assetSiteId, {
      id: `asset-${Date.now()}`, siteId: assetSiteId, name: assetForm.name, code: assetForm.code,
      assetType: assetForm.assetType, equipmentSystem: assetForm.equipmentSystem, operationalStatus: 'Active',
      riskLevel: assetForm.risk, openGapCount: 0, linkedActionCount: 0, lastVerificationDate: new Date().toISOString().slice(0, 10),
    });
    setAssetSiteId('');
    setAssetForm({ name: '', code: '', assetType: 'Compressor', equipmentSystem: 'Compression', risk: 'medium' });
    setError('');
  }

  return (
    <AppShell breadcrumbs={[{ label: 'Administration', href: '/admin' }, { label: 'Sites & Assets' }]}>
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div><h1 className="text-xl font-bold">Manage Sites & Assets</h1><p className="text-sm text-muted-foreground">Maintain mocked operating locations and their equipment register.</p></div>
          <Button size="sm" onClick={() => setSiteOpen(true)}><Plus className="mr-1 h-4 w-4" />Add Site</Button>
        </div>

        <div className="divide-y rounded-lg border bg-card">
          {sites.map(site => (
            <div key={site.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-md bg-primary/10 p-2 text-primary"><MapPin className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{site.name}</h2><span className="font-mono text-xs text-muted-foreground">{site.siteCode}</span></div>
                  <p className="text-xs text-muted-foreground">{site.location} · {site.siteType} · {site.responsibleManager}</p>
                </div>
                <Button variant="outline" size="sm" className="h-7 gap-1 text-xs" onClick={() => { setAssetSiteId(site.id); setError(''); }}><Plus className="h-3.5 w-3.5" />Add Asset</Button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {site.assets.map(asset => <div key={asset.id} className="rounded-md border bg-muted/20 p-2.5"><div className="flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-xs font-medium">{asset.name}</span></div><p className="mt-1 text-[11px] text-muted-foreground">{asset.code} · {asset.assetType} · {asset.riskLevel} risk</p></div>)}
                {site.assets.length === 0 && <span className="text-xs text-muted-foreground">No assets added</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={siteOpen} onOpenChange={setSiteOpen}>
        <DialogContent className="sm:max-w-2xl"><DialogHeader><DialogTitle>Add Site & Initial Asset</DialogTitle><DialogDescription>Creates mocked site and asset records for this prototype session.</DialogDescription></DialogHeader>
          <div className="grid gap-3 p-1 sm:grid-cols-2">
            <div><Label>Site name</Label><Input value={siteForm.name} onChange={e => updateSite('name', e.target.value)} /></div>
            <div><Label>Site code</Label><Input value={siteForm.siteCode} onChange={e => updateSite('siteCode', e.target.value)} /></div>
            <div><Label>Location</Label><Input value={siteForm.location} onChange={e => updateSite('location', e.target.value)} /></div>
            <div><Label>Region</Label><Input value={siteForm.region} onChange={e => updateSite('region', e.target.value)} /></div>
            <div><Label>Site type</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={siteForm.siteType} onChange={e => updateSite('siteType', e.target.value)}>{SITE_TYPES.map(type => <option key={type}>{type}</option>)}</select></div>
            <div><Label>Responsible manager</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={siteForm.manager} onChange={e => updateSite('manager', e.target.value)}><option value="">Select manager</option>{users.map(user => <option key={user.id}>{user.name}</option>)}</select></div>
            <div className="border-t pt-3 sm:col-span-2"><p className="text-xs font-semibold">Initial asset (optional)</p></div>
            <div><Label>Asset name</Label><Input value={siteForm.assetName} onChange={e => updateSite('assetName', e.target.value)} /></div>
            <div><Label>Asset code</Label><Input value={siteForm.assetCode} onChange={e => updateSite('assetCode', e.target.value)} /></div>
            <div><Label>Asset type</Label><Input value={siteForm.assetType} onChange={e => updateSite('assetType', e.target.value)} /></div>
            <div><Label>Equipment system</Label><Input value={siteForm.equipmentSystem} onChange={e => updateSite('equipmentSystem', e.target.value)} /></div>
            {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="outline" onClick={() => setSiteOpen(false)}>Cancel</Button><Button onClick={submitSite}>Create Site</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assetSiteId)} onOpenChange={open => !open && setAssetSiteId('')}>
        <DialogContent><DialogHeader><DialogTitle>Add Asset</DialogTitle><DialogDescription>Add equipment to {sites.find(site => site.id === assetSiteId)?.name}.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>Asset name</Label><Input value={assetForm.name} onChange={e => updateAsset('name', e.target.value)} /></div>
            <div><Label>Asset code</Label><Input value={assetForm.code} onChange={e => updateAsset('code', e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3"><div><Label>Asset type</Label><Input value={assetForm.assetType} onChange={e => updateAsset('assetType', e.target.value)} /></div><div><Label>Equipment system</Label><Input value={assetForm.equipmentSystem} onChange={e => updateAsset('equipmentSystem', e.target.value)} /></div></div>
            <div><Label>Risk level</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={assetForm.risk} onChange={e => updateAsset('risk', e.target.value)}>{RISK_LEVELS.map(risk => <option key={risk}>{risk}</option>)}</select></div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setAssetSiteId('')}>Cancel</Button><Button onClick={submitAsset}>Add Asset</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
