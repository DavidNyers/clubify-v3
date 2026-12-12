import type { Language } from '../types.js';
import { de, type Translations as BaseTranslations } from './de.js';
import { en } from './en.js';
import { es } from './es.js';
import { it } from './it.js';
import { fr } from './fr.js';
import {
  EXTRA_TRANSLATIONS,
  localizeClubifyPhrase,
  pickLocalized,
  type ExtraTranslations,
  type LocalizedFields,
} from './extra.js';
import { ADMIN_TRANSLATIONS, type AdminTranslations } from './admin.js';
import { HOME_EXPERIENCE_TRANSLATIONS, type HomeExperienceTranslations } from './homeDesigns.js';

export type Translations = Omit<BaseTranslations, 'admin'> & {
  ui: ExtraTranslations;
  admin: Omit<BaseTranslations['admin'], 'users'> & AdminTranslations;
  homeExp: HomeExperienceTranslations;
};
export type { ExtraTranslations, LocalizedFields, AdminTranslations, HomeExperienceTranslations };
export { pickLocalized, localizeClubifyPhrase, ADMIN_TRANSLATIONS, HOME_EXPERIENCE_TRANSLATIONS };

export const DICTIONARIES: Record<Language, Translations> = {
  de: { ...de, ui: EXTRA_TRANSLATIONS.de, admin: { ...de.admin, ...ADMIN_TRANSLATIONS.de }, homeExp: HOME_EXPERIENCE_TRANSLATIONS.de },
  en: { ...en, ui: EXTRA_TRANSLATIONS.en, admin: { ...en.admin, ...ADMIN_TRANSLATIONS.en }, homeExp: HOME_EXPERIENCE_TRANSLATIONS.en },
  es: { ...es, ui: EXTRA_TRANSLATIONS.es, admin: { ...es.admin, ...ADMIN_TRANSLATIONS.es }, homeExp: HOME_EXPERIENCE_TRANSLATIONS.es },
  it: { ...it, ui: EXTRA_TRANSLATIONS.it, admin: { ...it.admin, ...ADMIN_TRANSLATIONS.it }, homeExp: HOME_EXPERIENCE_TRANSLATIONS.it },
  fr: { ...fr, ui: EXTRA_TRANSLATIONS.fr, admin: { ...fr.admin, ...ADMIN_TRANSLATIONS.fr }, homeExp: HOME_EXPERIENCE_TRANSLATIONS.fr },
};

export const LANGUAGE_META: Record<Language, { label: string; native: string; flag: string; locale: string }> = {
  de: { label: 'German', native: 'Deutsch', flag: '🇩🇪', locale: 'de-AT' },
  en: { label: 'English', native: 'English', flag: '🇬🇧', locale: 'en-GB' },
  es: { label: 'Spanish', native: 'Español', flag: '🇪🇸', locale: 'es-ES' },
  it: { label: 'Italian', native: 'Italiano', flag: '🇮🇹', locale: 'it-IT' },
  fr: { label: 'French', native: 'Français', flag: '🇫🇷', locale: 'fr-FR' },
};

export function detectLanguage(browserLang?: string | null): Language {
  if (!browserLang) return 'de';
  const code = browserLang.toLowerCase().slice(0, 2);
  if (code === 'de' || code === 'en' || code === 'es' || code === 'it' || code === 'fr') {
    return code;
  }
  return 'en';
}
