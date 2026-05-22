// i18n exports
export { LanguageProvider, useLanguage, LANGUAGES, LanguageContext } from '../context/LanguageContext';
export type { Language, LanguageInfo } from '../context/LanguageContext';

// Translation files
import fr from './translations/fr.json';
import en from './translations/en.json';
import ln from './translations/ln.json';
import sw from './translations/sw.json';

export const translations = { fr, en, ln, sw };
