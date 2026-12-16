import type { TFunction } from 'i18next';
import type { Issue } from '../../../shared/types';
import { ApiError } from '../api';

/** A tab opened before a deploy may get a code it has no text for, hence the UNKNOWN fallback. */
export function errorText(t: TFunction, error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.UNKNOWN');
  const { code, details } = error;
  if (code === 'LLM_UNAVAILABLE') return t([`llmErrors.${details.reason ?? 'network'}`, 'errors.UNKNOWN']);
  return t([`errors.${code}`, 'errors.UNKNOWN'], { attempts: details.attempts });
}

export const issueText = (t: TFunction, issue: Issue): string => t(`issues.${issue.code}`, { ...issue });

export const errorIssues = (error: unknown): Issue[] =>
  error instanceof ApiError ? (error.details.issues ?? []) : [];
