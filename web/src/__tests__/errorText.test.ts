import i18n from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ApiErrorCode } from '../../../shared/types';
import { ApiError } from '../api';
import { en } from '../i18n/en';
import { errorText } from '../lib/errorText';

beforeAll(() => i18n.init({ resources: { en: { translation: en } }, lng: 'en' }));

describe('errorText', () => {
  it('a known code has its own text', () => {
    expect(errorText(i18n.t, new ApiError('NOT_A_SCENE'))).toBe(en.errors.NOT_A_SCENE);
    expect(errorText(i18n.t, new ApiError('LLM_UNAVAILABLE', { reason: 'empty' }))).toBe(en.llmErrors.empty);
  });

  it('a code this page does not know yet → a general text, not the key', () => {
    const error = new ApiError('ADDED_LATER' as ApiErrorCode);
    expect(errorText(i18n.t, error)).toBe(en.errors.UNKNOWN);
  });
});
