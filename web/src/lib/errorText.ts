import type { TFunction } from 'i18next';
import type { Issue } from '../../../shared/types';
import { ApiError } from '../api';

export function errorText(t: TFunction, error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.UNKNOWN');
  const { code, details } = error;
  if (code === 'LLM_UNAVAILABLE') return t(`llmErrors.${details.reason ?? 'network'}`);
  return t(`errors.${code}`, { attempts: details.attempts });
}

export const issueText = (t: TFunction, issue: Issue): string => t(`issues.${issue.code}`, { ...issue });

export const errorIssues = (error: unknown): Issue[] =>
  error instanceof ApiError ? (error.details.issues ?? []) : [];
