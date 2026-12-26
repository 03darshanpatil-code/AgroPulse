import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { LANGUAGES, STORAGE_PREFIX } from '../data/constants';
import type { Language } from '../types';
import { en } from './en';
import { kn } from './kn';
import { hi } from './hi';
import { te } from './te';
import { ta } from './ta';
import { mr } from './mr';
import type { Translation } from './types';

export type { Translation } from './types';

export const resources: Record<Language, { translation: Translation }> = {
  en: { translation: en },
  kn: { translation: kn },
  hi: { translation: hi },
  te: { translation: te },
  ta: { translation: ta },
  mr: { translation: mr },
};

const LANGUAGE_KEY = `${STORAGE_PREFIX}language`;

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language.code === value);
}

export function getStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(stored) ? stored : 'en';
  } catch {
    return 'en';
  }
}

const initialLanguage = getStoredLanguage();

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: initialLanguage,
    fallbackLng: 'en',
    keySeparator: false,
    nsSeparator: false,
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage;
}

export function changeLanguage(language: Language): void {
  if (!isLanguage(language)) return;
  void i18n.changeLanguage(language);
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Ignore storage errors. The language still changes for this session.
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
}

export function languageLabel(language: Language): string {
  return LANGUAGES.find((item) => item.code === language)?.native ?? 'English';
}

export default i18n;
