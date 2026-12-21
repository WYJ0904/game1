import { createContext, useContext } from 'react';
import type { LocalizedText, Locale, MessageDictionary } from './types';

export interface I18nContextValue {
  readonly locale: Locale;
  readonly messages: MessageDictionary;
  readonly setLocale: (locale: Locale) => void;
  readonly toggleLocale: () => void;
  readonly pick: (text: LocalizedText) => string;
}

export const I18nContext = createContext<I18nContextValue | null>(null);

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
