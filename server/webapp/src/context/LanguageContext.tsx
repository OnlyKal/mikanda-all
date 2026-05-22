import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';

// Import translations
import fr from '../i18n/translations/fr.json';
import en from '../i18n/translations/en.json';
import ln from '../i18n/translations/ln.json';
import sw from '../i18n/translations/sw.json';

// Types
export type Language = 'fr' | 'en' | 'ln' | 'sw';

export interface LanguageInfo {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'ln', name: 'Lingala', nativeName: 'Lingála', flag: '🇨🇩' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: '🇹🇿' },
];

// Translations map
type TranslationDict = Record<string, unknown>;
const translations: Record<Language, TranslationDict> = { fr, en, ln, sw };

// Context interface
interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  languages: LanguageInfo[];
  currentLanguage: LanguageInfo;
}

// Create context
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Storage key
const LANGUAGE_STORAGE_KEY = 'mikanda_language';

// Get nested value from object using dot notation
const getNestedValue = (obj: TranslationDict, path: string): string | undefined => {
  const keys = path.split('.');
  let current: unknown = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  
  return typeof current === 'string' ? current : undefined;
};

// Provider props
interface LanguageProviderProps {
  children: ReactNode;
}

// Provider component
export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  // Initialize language from localStorage or default to French
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored && ['fr', 'en', 'ln', 'sw'].includes(stored)) {
        return stored as Language;
      }
    }
    return 'fr';
  });

  // Save language to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    // Also update document lang attribute
    document.documentElement.lang = language;
  }, [language]);

  // Set language function - updates localStorage immediately then state
  const setLanguage = useCallback((lang: Language) => {
    if (lang !== language) {
      // Update localStorage FIRST so API calls use the new language
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      document.documentElement.lang = lang;
      setLanguageState(lang);
    }
  }, [language]);

  // Translation function
  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    const currentTranslations = translations[language];
    let value = getNestedValue(currentTranslations, key);
    
    // Fallback to French if translation not found
    if (!value && language !== 'fr') {
      value = getNestedValue(translations.fr, key);
    }
    
    // Return key if no translation found
    if (!value) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }
    
    // Replace parameters if provided (translations use {param} syntax)
    if (params) {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        value = value!.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
      });
    }
    
    return value;
  }, [language]);

  // Current language info
  const currentLanguage = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];

  const value: LanguageContextType = {
    language,
    setLanguage,
    t,
    languages: LANGUAGES,
    currentLanguage,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook
export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

// Export context for advanced use cases
export { LanguageContext };
