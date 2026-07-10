// ─── Core Types ────────────────────────────────────────────────────────────

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';
export type SiteType = 'Compressor Station' | 'Transmission Pipeline' | 'Metering Station' | 'Pump Station' | 'Tank Battery';
export type OperationalStatus = 'Active' | 'Inactive' | 'Under Maintenance' | 'Decommissioned';

export type PSIGapStatus =
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'Evidence Pending'
  | 'Under Review'
  | 'Overdue'
  | 'Closed'
  | 'Escalated';

export type CorrectiveActionStatus =
  | 'Not Started'
  | 'Assigned'
  | 'In Progress'
  | 'Blocked'
  | 'Evidence Required'
  | 'Submitted for Review'
  | 'Complete'
  | 'Overdue';

export type EvidenceStatus =
  | 'Missing'
  | 'Draft'
  | 'Uploaded'
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Replacement Requested';

export type EvidenceType =
  | 'Photo'
  | 'Document'
  | 'Inspection Note'
  | 'Engineer Sign-Off'
  | 'Updated Drawing'
  | 'Datasheet'
  | 'Field Verification';

export type RequirementCategory =
  | 'Process Safety Information'
  | 'Mechanical Integrity'
  | 'Operating Procedures'
  | 'Emergency Response'
  | 'Training/Competency'
  | 'Management of Change'
  | 'Audit/Inspection'
  | 'Equipment Documentation'
  | 'Field Verification'
  | 'Regulatory Compliance';

export type GapSource =
  | 'Audit Finding'
  | 'Field Note'
  | 'Inspection'
  | 'Regulatory Review'
  | 'Internal Review'
  | 'Incident Investigation';

export type UserRole =
  | 'Compliance Manager'
  | 'EHS Manager'
  | 'Field Supervisor'
  | 'Operations Manager'
  | 'Auditor / Reviewer'
  | 'Admin';

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

// ─── Activity Event ─────────────────────────────────────────────────────────

export type ActivityEventType =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'owner_assigned'
  | 'evidence_uploaded'
  | 'evidence_approved'
  | 'evidence_rejected'
  | 'comment_added'
  | 'linked'
  | 'escalated'
  | 'closed'
  | 'due_date_changed'
  | 'review_requested'
  | 'reviewer_assigned';

export interface ActivityEvent {
  id: string;
  recordType: 'psi-gap' | 'corrective-action' | 'evidence' | 'field-note' | 'audit-finding' | 'site' | 'system';
  recordId: string;
  action: ActivityEventType;
  description: string;
  user: string;
  userRole: UserRole;
  timestamp: string;
  previousValue?: string;
  newValue?: string;
  iconType?: string;
}

// ─── User ───────────────────────────────────────────────────────────────────

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  assignedSites: string[];
  openItems: number;
  status: 'Active' | 'Inactive';
  lastActive: string;
  avatarInitials: string;
  avatarColor: string;
}

// ─── Site ───────────────────────────────────────────────────────────────────

export interface Asset {
  id: string;
  name: string;
  code: string;
  siteId: string;
  assetType: string;
  equipmentSystem: string;
  manufacturer?: string;
  operationalStatus: OperationalStatus;
  riskLevel: RiskLevel;
  openGapCount: number;
  linkedActionCount: number;
  lastVerificationDate: string;
}

export interface Site {
  id: string;
  name: string;
  siteCode: string;
  location: string;
  region: string;
  siteType: SiteType;
  operationalStatus: OperationalStatus;
  overallRiskLevel: RiskLevel;
  openPSIGapCount: number;
  openCorrectiveActionCount: number;
  linkedAuditFindingCount: number;
  pendingEvidenceCount: number;
  responsibleManager: string;
  lastInspectionDate: string;
  lastUpdated: string;
  assets: Asset[];
}

// ─── PSI Gap ────────────────────────────────────────────────────────────────

export interface PSIGap {
  id: string;
  title: string;
  siteId: string;
  assetId: string;
  equipmentSystem: string;
  requirementCategory: RequirementCategory;
  description: string;
  missingInformation: string[];
  source: GapSource;
  riskLevel: RiskLevel;
  dateIdentified: string;
  owner: string;
  dueDate: string;
  linkedFieldNoteIds: string[];
  linkedAuditFindingIds: string[];
  linkedCorrectiveActionIds: string[];
  requiredEvidenceTypes: EvidenceType[];
  uploadedEvidenceIds: string[];
  status: PSIGapStatus;
  reviewStatus: 'Not Submitted' | 'Pending Review' | 'Approved' | 'Rejected';
  closeoutStatus: 'Open' | 'Closed';
  createdBy: string;
  createdDate: string;
  lastUpdated: string;
  escalationReason?: string;
  comments: Comment[];
  activityHistory: ActivityEvent[];
  closedDate?: string;
  closedBy?: string;
  closeoutSummary?: string;
}

// ─── Field Note ─────────────────────────────────────────────────────────────

export interface FieldNote {
  id: string;
  siteId: string;
  assetId: string;
  observation: string;
  fullDetails: string;
  submittedBy: string;
  timestamp: string;
  riskFlag: RiskLevel;
  mockPhotoUrl?: string;
  linkedPSIGapId?: string;
  linkedCorrectiveActionId?: string;
  conversionStatus: 'None' | 'Linked' | 'Converted to Gap' | 'Converted to Action';
}

// ─── Audit Finding ──────────────────────────────────────────────────────────

export interface AuditFinding {
  id: string;
  auditName: string;
  title: string;
  siteId: string;
  assetId: string;
  requirementCategory: RequirementCategory;
  findingDescription: string;
  riskLevel: RiskLevel;
  evidenceNeeded: string[];
  owner: string;
  dueDate: string;
  linkedPSIGapId?: string;
  linkedCorrectiveActionId?: string;
  closeoutStatus: 'Open' | 'In Progress' | 'Closed';
  reviewer: string;
  auditDate: string;
}

// ─── Corrective Action ───────────────────────────────────────────────────────

export interface CorrectiveAction {
  id: string;
  title: string;
  description: string;
  linkedPSIGapId?: string;
  linkedAuditFindingId?: string;
  linkedSiteId: string;
  linkedAssetId: string;
  owner: string;
  assignedBy: string;
  assignedDate: string;
  dueDate: string;
  priority: Priority;
  requiredEvidence: EvidenceType[];
  status: CorrectiveActionStatus;
  percentComplete: number;
  nextStep: string;
  completionNote?: string;
  evidenceIds: string[];
  reviewStatus: 'Not Submitted' | 'Pending Review' | 'Approved' | 'Rejected';
  lastUpdated: string;
  activityHistory: ActivityEvent[];
}

// ─── Evidence ────────────────────────────────────────────────────────────────

export interface Evidence {
  id: string;
  title: string;
  linkedPSIGapId?: string;
  linkedCorrectiveActionId?: string;
  evidenceType: EvidenceType;
  mockFileName: string;
  mockFileType: string;
  mockFileSize: string;
  mockPreviewIcon?: string;
  fieldNote?: string;
  uploadedBy: string;
  uploadDate: string;
  reviewer?: string;
  reviewerComment?: string;
  reviewRecommendation?: 'Approve' | 'Reject';
  recommendedBy?: string;
  recommendationDate?: string;
  reviewStatus: EvidenceStatus;
  reviewDate?: string;
  version: number;
}

// ─── Comment ─────────────────────────────────────────────────────────────────

export interface Comment {
  id: string;
  author: string;
  authorRole: UserRole;
  content: string;
  timestamp: string;
  linkedRecordId?: string;
}

// ─── App State ───────────────────────────────────────────────────────────────

export interface AppState {
  currentRole: UserRole;
  currentUser: AppUser;
  sites: Site[];
  psiGaps: PSIGap[];
  fieldNotes: FieldNote[];
  auditFindings: AuditFinding[];
  correctiveActions: CorrectiveAction[];
  evidence: Evidence[];
  activityFeed: ActivityEvent[];
  users: AppUser[];
  darkMode: boolean;
  sidebarCollapsed: boolean;
}
