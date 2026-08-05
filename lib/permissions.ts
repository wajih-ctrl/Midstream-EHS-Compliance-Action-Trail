import type { UserRole } from './types';

export type RoleCapability =
  | 'reportObservation'
  | 'createPSIGap'
  | 'createCorrectiveAction'
  | 'assignWork'
  | 'updateAssignedAction'
  | 'uploadEvidence'
  | 'reviewEvidence'
  | 'recommendEvidence'
  | 'finalEvidenceDecision'
  | 'closePSIGap'
  | 'reopenPSIGap'
  | 'manageAdministration';

export interface RoleWorkspace {
  displayName: string;
  dashboardTitle: string;
  dashboardDescription: string;
  responsibility: string;
  capabilities: RoleCapability[];
  navigation: string[];
}

export const ROLE_WORKSPACES: Record<UserRole, RoleWorkspace> = {
  'Field Supervisor': {
    displayName: 'Field Supervisor',
    dashboardTitle: 'My Field Reports',
    dashboardDescription: 'Report observations and track the status of items submitted from your assigned sites.',
    responsibility: 'Reports field observations, risks, notes, and supporting photos.',
    capabilities: ['reportObservation'],
    navigation: ['/dashboard', '/field-notes', '/sites'],
  },
  'EHS Manager': {
    displayName: 'EHS Manager',
    dashboardTitle: 'Observation & Action Oversight',
    dashboardDescription: 'Review field observations, assign corrective work, and monitor remediation deadlines.',
    responsibility: 'Creates, assigns, prioritizes, and monitors corrective actions.',
    capabilities: ['createPSIGap', 'createCorrectiveAction', 'assignWork'],
    navigation: ['/dashboard', '/field-notes', '/psi-gaps', '/corrective-actions', '/sites', '/search', '/reports'],
  },
  'Operations Manager': {
    displayName: 'Operations Manager',
    dashboardTitle: 'My Assigned Actions',
    dashboardDescription: 'Complete assigned corrective work, update progress, and submit supporting evidence.',
    responsibility: 'Completes assigned actions, updates progress, and uploads evidence for review.',
    capabilities: ['updateAssignedAction', 'uploadEvidence'],
    navigation: ['/dashboard', '/corrective-actions', '/evidence', '/sites'],
  },
  'Auditor / Reviewer': {
    displayName: 'Auditor / Reviewer',
    dashboardTitle: 'Evidence Review Queue',
    dashboardDescription: 'Review findings and evidence, add comments, and send recommendations to Compliance.',
    responsibility: 'Reviews evidence and recommends approval or rejection without making the final decision.',
    capabilities: ['reviewEvidence', 'recommendEvidence'],
    navigation: ['/dashboard', '/audit-findings', '/evidence', '/psi-gaps', '/closeout-trail', '/search'],
  },
  'Compliance Manager': {
    displayName: 'Compliance Manager',
    dashboardTitle: 'Compliance Decision Center',
    dashboardDescription: 'Review auditor recommendations, make final evidence decisions, and close PSI gaps.',
    responsibility: 'Makes final evidence and PSI gap closeout decisions.',
    capabilities: ['finalEvidenceDecision', 'closePSIGap', 'reopenPSIGap'],
    navigation: ['/dashboard', '/psi-gaps', '/evidence', '/closeout-trail', '/sites', '/search', '/reports'],
  },
  Admin: {
    displayName: 'Administrator',
    dashboardTitle: 'Administration Workspace',
    dashboardDescription: 'Manage users, roles, sites, assets, reference data, settings, and demo records.',
    responsibility: 'Administers the demo environment without performing operational approvals or closeouts.',
    capabilities: ['manageAdministration'],
    navigation: ['/dashboard', '/admin', '/admin/users', '/admin/sites', '/admin/settings', '/admin/activity'],
  },
};

export function hasCapability(role: UserRole, capability: RoleCapability) {
  return ROLE_WORKSPACES[role].capabilities.includes(capability);
}

export function roleDisplayName(role: UserRole) {
  return ROLE_WORKSPACES[role].displayName;
}

const PROTECTED_ROUTES: Array<{ prefix: string; capability: RoleCapability }> = [
  { prefix: '/admin', capability: 'manageAdministration' },
  { prefix: '/corrective-actions/new', capability: 'createCorrectiveAction' },
  { prefix: '/psi-gaps/new', capability: 'createPSIGap' },
  { prefix: '/evidence/upload', capability: 'uploadEvidence' },
];

export function canAccessRoute(role: UserRole, pathname: string) {
  if (pathname === '/audit-findings/new') return false;
  const protectedRoute = PROTECTED_ROUTES.find(route =>
    pathname === route.prefix || pathname.startsWith(`${route.prefix}/`),
  );
  return !protectedRoute || hasCapability(role, protectedRoute.capability);
}
