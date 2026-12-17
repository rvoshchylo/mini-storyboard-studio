import { expect, it } from 'vitest';
import { en } from '../i18n/en';
import { uk } from '../i18n/uk';

const PLURAL = /_(one|few|many|other)$/;

function shape(tree: object, path = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(tree) as [string, string | object][]) {
    const full = `${path}${key}`;
    if (typeof value === 'string') {
      const variables = [...value.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort();
      result.set(full.replace(PLURAL, ''), variables.join());
    } else {
      for (const entry of shape(value, `${full}.`)) result.set(...entry);
    }
  }
  return result;
}

it('both languages have the same keys and variables', () => {
  expect(Object.fromEntries(shape(en))).toEqual(Object.fromEntries(shape(uk)));
});
