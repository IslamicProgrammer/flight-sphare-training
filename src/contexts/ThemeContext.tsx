import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'default' | 'centrum' | 'emerald';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'app-theme-mode';
const ORDER: ThemeMode[] = ['default', 'centrum', 'emerald'];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Always open with light ("centrum") theme by default on a fresh session.
  // User can still switch themes; the choice persists only within the current tab session.
  const [theme, setThemeState] = useState<ThemeMode>('centrum');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-default', 'theme-centrum', 'theme-emerald');
    root.classList.add(`theme-${theme}`);
    // Enable Tailwind dark: variants when a dark theme is active
    root.classList.toggle('dark', theme === 'emerald');
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setThemeState(t => ORDER[(ORDER.indexOf(t) + 1) % ORDER.length]);
  const setTheme = (t: ThemeMode) => setThemeState(t);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
