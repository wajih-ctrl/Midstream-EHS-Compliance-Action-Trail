import type { CorrectiveAction } from './types';

export function isCorrectiveActionOverdue(action: CorrectiveAction) {
  if (action.status === 'Complete') return false;
  return action.status === 'Overdue' || new Date(action.dueDate).getTime() < Date.now();
}
