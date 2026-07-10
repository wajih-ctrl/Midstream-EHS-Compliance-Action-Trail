'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppUser, Site, PSIGap, FieldNote, AuditFinding,
  CorrectiveAction, Evidence, ActivityEvent, UserRole, PSIGapStatus,
  CorrectiveActionStatus, EvidenceStatus
} from './types';
import {
  MOCK_USERS, MOCK_SITES, MOCK_PSI_GAPS, MOCK_FIELD_NOTES,
  MOCK_AUDIT_FINDINGS, MOCK_CORRECTIVE_ACTIONS, MOCK_EVIDENCE, MOCK_ACTIVITY_FEED
} from './mock-data';

interface AppStore {
  // Auth/Role
  currentRole: UserRole;
  currentUser: AppUser;
  setRole: (role: UserRole) => void;

  // Data
  sites: Site[];
  psiGaps: PSIGap[];
  fieldNotes: FieldNote[];
  auditFindings: AuditFinding[];
  correctiveActions: CorrectiveAction[];
  evidence: Evidence[];
  activityFeed: ActivityEvent[];
  users: AppUser[];

  // UI
  darkMode: boolean;
  sidebarCollapsed: boolean;
  toggleDarkMode: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // PSI Gap actions
  updatePSIGapStatus: (gapId: string, status: PSIGapStatus) => void;
  updatePSIGapOwner: (gapId: string, owner: string) => void;
  closePSIGap: (gapId: string, summary: string, reviewer: string, effectiveDate: string) => void;
  addCommentToPSIGap: (gapId: string, comment: string) => void;
  addPSIGap: (gap: PSIGap) => void;
  escalatePSIGap: (gapId: string, reason: string) => void;

  // Corrective Action actions
  updateCAStatus: (caId: string, status: CorrectiveActionStatus, percentComplete?: number) => void;
  updateCANextStep: (caId: string, nextStep: string) => void;
  addCorrectiveAction: (ca: CorrectiveAction) => void;

  // Evidence actions
  addEvidence: (ev: Evidence) => void;
  updateEvidenceStatus: (evId: string, status: EvidenceStatus, reviewerComment?: string, reviewer?: string) => void;
  recommendEvidence: (evId: string, recommendation: 'Approve' | 'Reject', reviewerComment?: string, reviewer?: string) => void;

  // Field Note actions
  addFieldNote: (note: FieldNote) => void;
  linkFieldNoteToPSI: (noteId: string, gapId: string) => void;
  linkFieldNoteToAction: (noteId: string, actionId: string) => void;

  // Activity
  addActivityEvent: (event: ActivityEvent) => void;

  // Admin
  resetMockData: () => void;
  addUser: (user: AppUser) => void;
  updateUser: (userId: string, updates: Partial<AppUser>) => void;
  addSite: (site: Site) => void;
  addAuditFinding: (finding: AuditFinding) => void;
}

const DEFAULT_USER = MOCK_USERS[0];

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      currentRole: DEFAULT_USER.role,
      currentUser: DEFAULT_USER,
      sites: MOCK_SITES,
      psiGaps: MOCK_PSI_GAPS,
      fieldNotes: MOCK_FIELD_NOTES,
      auditFindings: MOCK_AUDIT_FINDINGS,
      correctiveActions: MOCK_CORRECTIVE_ACTIONS,
      evidence: MOCK_EVIDENCE,
      activityFeed: MOCK_ACTIVITY_FEED,
      users: MOCK_USERS,
      darkMode: false,
      sidebarCollapsed: false,

      setRole: (role) => {
        const user = MOCK_USERS.find(u => u.role === role) || MOCK_USERS[0];
        set({ currentRole: role, currentUser: user });
      },

      toggleDarkMode: () => set(s => ({ darkMode: !s.darkMode })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      updatePSIGapStatus: (gapId, status) => {
        const { currentUser, psiGaps } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gapId,
          action: 'status_changed',
          description: `Status changed to ${status}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(),
          previousValue: psiGaps.find(g => g.id === gapId)?.status,
          newValue: status,
        };
        set(s => ({
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? { ...g, status, lastUpdated: new Date().toISOString(), activityHistory: [...g.activityHistory, event] }
              : g
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      updatePSIGapOwner: (gapId, owner) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gapId,
          action: 'owner_assigned', description: `Owner changed to ${owner}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(), newValue: owner,
        };
        set(s => ({
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? { ...g, owner, status: 'Assigned', lastUpdated: new Date().toISOString(), activityHistory: [...g.activityHistory, event] }
              : g
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      closePSIGap: (gapId, summary, reviewer, effectiveDate) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gapId,
          action: 'closed', description: `PSI gap closed by ${reviewer}. ${summary}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(), newValue: 'Closed',
        };
        set(s => ({
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? {
                  ...g, status: 'Closed', closeoutStatus: 'Closed', reviewStatus: 'Approved',
                  closedDate: effectiveDate, closedBy: reviewer, closeoutSummary: summary,
                  lastUpdated: new Date().toISOString(), activityHistory: [...g.activityHistory, event],
                }
              : g
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      addCommentToPSIGap: (gapId, content) => {
        const { currentUser } = get();
        const comment = {
          id: `c-${Date.now()}`, author: currentUser.name, authorRole: currentUser.role,
          content, timestamp: new Date().toISOString(),
        };
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gapId,
          action: 'comment_added', description: `Comment added by ${currentUser.name}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => ({
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? { ...g, comments: [...g.comments, comment], activityHistory: [...g.activityHistory, event], lastUpdated: new Date().toISOString() }
              : g
          ),
        }));
      },

      addPSIGap: (gap) => {
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gap.id,
          action: 'created', description: `PSI gap ${gap.id} created`,
          user: gap.createdBy, userRole: get().currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => ({
          psiGaps: [gap, ...s.psiGaps],
          fieldNotes: s.fieldNotes.map(note => gap.linkedFieldNoteIds.includes(note.id)
            ? { ...note, linkedPSIGapId: gap.id, conversionStatus: 'Converted to Gap' }
            : note),
          auditFindings: s.auditFindings.map(finding => gap.linkedAuditFindingIds.includes(finding.id)
            ? { ...finding, linkedPSIGapId: gap.id, closeoutStatus: 'In Progress' }
            : finding),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      escalatePSIGap: (gapId, reason) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'psi-gap', recordId: gapId,
          action: 'escalated', description: `Gap escalated: ${reason}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => ({
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? { ...g, status: 'Escalated', escalationReason: reason, lastUpdated: new Date().toISOString(), activityHistory: [...g.activityHistory, event] }
              : g
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      updateCAStatus: (caId, status, percentComplete) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'corrective-action', recordId: caId,
          action: 'status_changed', description: `Status changed to ${status}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(), newValue: status,
        };
        set(s => ({
          correctiveActions: s.correctiveActions.map(a =>
            a.id === caId
              ? { ...a, status, percentComplete: percentComplete ?? a.percentComplete, lastUpdated: new Date().toISOString(), activityHistory: [...a.activityHistory, event] }
              : a
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      updateCANextStep: (caId, nextStep) => {
        set(s => ({
          correctiveActions: s.correctiveActions.map(a =>
            a.id === caId ? { ...a, nextStep, lastUpdated: new Date().toISOString() } : a
          ),
        }));
      },

      addCorrectiveAction: (ca) => {
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'corrective-action', recordId: ca.id,
          action: 'created', description: `Corrective action ${ca.id} created`,
          user: get().currentUser.name, userRole: get().currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => ({
          correctiveActions: [{ ...ca, activityHistory: [...ca.activityHistory, event] }, ...s.correctiveActions],
          psiGaps: ca.linkedPSIGapId ? s.psiGaps.map(g => g.id === ca.linkedPSIGapId
            ? { ...g, linkedCorrectiveActionIds: Array.from(new Set([...g.linkedCorrectiveActionIds, ca.id])), activityHistory: [...g.activityHistory, event] }
            : g) : s.psiGaps,
          auditFindings: ca.linkedAuditFindingId ? s.auditFindings.map(f => f.id === ca.linkedAuditFindingId
            ? { ...f, linkedCorrectiveActionId: ca.id, closeoutStatus: 'In Progress' }
            : f) : s.auditFindings,
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      addEvidence: (ev) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'evidence', recordId: ev.id,
          action: 'evidence_uploaded', description: `Evidence "${ev.title}" uploaded`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => {
          const updatedGaps = ev.linkedPSIGapId
            ? s.psiGaps.map(g =>
                g.id === ev.linkedPSIGapId
                  ? { ...g, uploadedEvidenceIds: [...g.uploadedEvidenceIds, ev.id], activityHistory: [...g.activityHistory, event], lastUpdated: new Date().toISOString() }
                  : g
              )
            : s.psiGaps;
          const updatedCAs = ev.linkedCorrectiveActionId
            ? s.correctiveActions.map(a =>
                a.id === ev.linkedCorrectiveActionId
                  ? { ...a, evidenceIds: [...a.evidenceIds, ev.id], lastUpdated: new Date().toISOString() }
                  : a
              )
            : s.correctiveActions;
          return {
            evidence: [ev, ...s.evidence],
            psiGaps: updatedGaps,
            correctiveActions: updatedCAs,
            activityFeed: [event, ...s.activityFeed],
          };
        });
      },

      updateEvidenceStatus: (evId, status, reviewerComment, reviewer) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'evidence', recordId: evId,
          action: status === 'Approved' ? 'evidence_approved' : 'evidence_rejected',
          description: `Evidence ${status.toLowerCase()} by ${currentUser.name}${reviewerComment ? ': ' + reviewerComment : ''}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(), newValue: status,
        };
        set(s => {
          const target = s.evidence.find(e => e.id === evId);
          const updatedEvidence = s.evidence.map(e => e.id === evId
            ? { ...e, reviewStatus: status, reviewerComment, reviewer: reviewer || currentUser.name, reviewDate: new Date().toISOString() }
            : e);
          const updatedGaps = target?.linkedPSIGapId ? s.psiGaps.map(g => {
            if (g.id !== target.linkedPSIGapId) return g;
            const linked = updatedEvidence.filter(e => e.linkedPSIGapId === g.id);
            const allApproved = linked.length > 0 && linked.every(e => e.reviewStatus === 'Approved');
            const reviewStatus: PSIGap['reviewStatus'] = status === 'Rejected' ? 'Rejected' : allApproved ? 'Approved' : 'Pending Review';
            return { ...g, reviewStatus, activityHistory: [...g.activityHistory, event], lastUpdated: new Date().toISOString() };
          }) : s.psiGaps;
          return { evidence: updatedEvidence, psiGaps: updatedGaps, activityFeed: [event, ...s.activityFeed] };
        });
      },

      recommendEvidence: (evId, recommendation, reviewerComment, reviewer) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'evidence', recordId: evId,
          action: 'review_requested',
          description: `Evidence ${recommendation.toLowerCase()} recommendation by ${currentUser.name}${reviewerComment ? ': ' + reviewerComment : ''}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(), newValue: recommendation,
        };
        set(s => {
          const target = s.evidence.find(e => e.id === evId);
          const updatedEvidence = s.evidence.map(e => e.id === evId
            ? {
                ...e,
                reviewStatus: 'Pending Review' as EvidenceStatus,
                reviewerComment,
                reviewer: reviewer || currentUser.name,
                reviewRecommendation: recommendation,
                recommendedBy: reviewer || currentUser.name,
                recommendationDate: new Date().toISOString(),
              }
            : e);
          const updatedGaps = target?.linkedPSIGapId ? s.psiGaps.map(g => {
            if (g.id !== target.linkedPSIGapId) return g;
            return { ...g, reviewStatus: 'Pending Review' as PSIGap['reviewStatus'], activityHistory: [...g.activityHistory, event], lastUpdated: new Date().toISOString() };
          }) : s.psiGaps;
          return { evidence: updatedEvidence, psiGaps: updatedGaps, activityFeed: [event, ...s.activityFeed] };
        });
      },

      addFieldNote: (note) => {
        set(s => ({ fieldNotes: [note, ...s.fieldNotes] }));
      },

      linkFieldNoteToPSI: (noteId, gapId) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'field-note', recordId: noteId,
          action: 'linked', description: `Field note linked to ${gapId}`,
          user: currentUser.name, userRole: currentUser.role,
          timestamp: new Date().toISOString(),
        };
        set(s => ({
          fieldNotes: s.fieldNotes.map(n =>
            n.id === noteId ? { ...n, linkedPSIGapId: gapId, conversionStatus: 'Linked' } : n
          ),
          psiGaps: s.psiGaps.map(g =>
            g.id === gapId
              ? { ...g, linkedFieldNoteIds: [...g.linkedFieldNoteIds, noteId], activityHistory: [...g.activityHistory, event] }
              : g
          ),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      linkFieldNoteToAction: (noteId, actionId) => {
        const { currentUser } = get();
        const event: ActivityEvent = {
          id: `act-${Date.now()}`, recordType: 'field-note', recordId: noteId,
          action: 'linked', description: `Field note converted to corrective action ${actionId}`,
          user: currentUser.name, userRole: currentUser.role, timestamp: new Date().toISOString(),
        };
        set(s => ({
          fieldNotes: s.fieldNotes.map(n => n.id === noteId
            ? { ...n, linkedCorrectiveActionId: actionId, conversionStatus: 'Converted to Action' }
            : n),
          activityFeed: [event, ...s.activityFeed],
        }));
      },

      addActivityEvent: (event) => {
        set(s => ({ activityFeed: [event, ...s.activityFeed] }));
      },

      resetMockData: () => {
        set({
          sites: MOCK_SITES, psiGaps: MOCK_PSI_GAPS, fieldNotes: MOCK_FIELD_NOTES,
          auditFindings: MOCK_AUDIT_FINDINGS, correctiveActions: MOCK_CORRECTIVE_ACTIONS,
          evidence: MOCK_EVIDENCE, activityFeed: MOCK_ACTIVITY_FEED, users: MOCK_USERS,
        });
      },

      addUser: (user) => {
        set(s => ({ users: [...s.users, user] }));
      },

      updateUser: (userId, updates) => {
        set(s => ({ users: s.users.map(u => u.id === userId ? { ...u, ...updates } : u) }));
      },

      addSite: (site) => {
        set(s => ({ sites: [...s.sites, site] }));
      },

      addAuditFinding: (finding) => {
        set(s => ({ auditFindings: [finding, ...s.auditFindings] }));
      },
    }),
    {
      name: 'ehs-compliance-trail',
      partialize: (state) => ({
        currentRole: state.currentRole,
        currentUser: state.currentUser,
        sites: state.sites,
        psiGaps: state.psiGaps,
        fieldNotes: state.fieldNotes,
        auditFindings: state.auditFindings,
        correctiveActions: state.correctiveActions,
        evidence: state.evidence,
        activityFeed: state.activityFeed,
        users: state.users,
        darkMode: state.darkMode,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
