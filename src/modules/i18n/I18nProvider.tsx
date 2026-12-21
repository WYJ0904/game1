import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { enUS } from './messages/en-US';
import { zhCN } from './messages/zh-CN';
import { I18nContext, type I18nContextValue } from './useI18n';
import type { Locale, LocalizedText, MessageDictionary } from './types';

const DICTIONARIES: Readonly<Record<Locale, MessageDictionary>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
};

export interface I18nProviderProps {
  readonly defaultLocale?: Locale;
  readonly children: ReactNode;
}

export function I18nProvider({ defaultLocale = 'zh-CN', children }: I18nProviderProps) {
  const [locale, setLocale] = useState<Locale>(defaultLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === 'zh-CN' ? 'en-US' : 'zh-CN'));
  }, []);

  const pick = useCallback((text: LocalizedText) => text[locale], [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      messages: DICTIONARIES[locale],
      setLocale,
      toggleLocale,
      pick,
    }),
    [locale, toggleLocale, pick],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
