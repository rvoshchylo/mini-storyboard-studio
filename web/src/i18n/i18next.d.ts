import 'i18next';
import type { uk } from './uk';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof uk };
  }
}
