import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const THEMES = [
  {
    id: 'default',
    name: 'Deep Space',
    desc: 'The classic professional look',
    primaryColor: '#3b82f6',
    sidebarBg: '#1e293b',
    uiBg: '#0f172a',
    accentColor: '#3b82f6',
    textPrimary: 'rgba(255, 255, 255, 0.87)',
    textSecondary: '#94a3b8',
    borderColor: '#334155',
    cardBg: '#1e293b',
    subtleBg: 'rgba(15, 23, 42, 0.4)',
    chartGrid: '#334155',
    sidebarText: 'rgba(255, 255, 255, 0.9)',
    sidebarTextSecondary: '#94a3b8',
  },
  {
    id: 'midnight',
    name: 'Midnight Elite',
    desc: 'High-contrast immersion',
    primaryColor: '#6366f1',
    sidebarBg: '#09090b',
    uiBg: '#020617',
    accentColor: '#6366f1',
    textPrimary: '#ffffff',
    textSecondary: '#64748b',
    borderColor: '#1e293b',
    cardBg: '#09090b',
    subtleBg: '#111111',
    chartGrid: '#1e293b',
    sidebarText: '#ffffff',
    sidebarTextSecondary: '#64748b',
  },
  {
    id: 'nordic',
    name: 'Nordic Steel',
    desc: 'Balanced slate & charcoal',
    primaryColor: '#06b6d4',
    sidebarBg: '#1e1e1e',
    uiBg: '#121212',
    accentColor: '#06b6d4',
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
    borderColor: '#334155',
    cardBg: '#1e1e1e',
    subtleBg: '#181818',
    chartGrid: '#334155',
    sidebarText: '#f8fafc',
    sidebarTextSecondary: '#94a3b8',
  },
  {
    id: 'light',
    name: 'Snow White',
    desc: 'Minimalist light theme with dark sidebar',
    primaryColor: '#2563eb',
    sidebarBg: '#1e293b', // Softer slate-based dark sidebar
    uiBg: '#f8fafc',
    accentColor: '#2563eb',
    textPrimary: '#0f172a',
    textSecondary: '#64748b',
    borderColor: '#e2e8f0',
    cardBg: '#ffffff',
    subtleBg: '#f1f5f9',
    chartGrid: '#e2e8f0',
    sidebarText: '#f8fafc', // Light text for dark sidebar in Snow White
    sidebarTextSecondary: '#94a3b8',
  }
];

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('app-theme');
    return saved ? JSON.parse(saved) : THEMES[0];
  });

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', theme.primaryColor);
    root.style.setProperty('--sidebar-bg', theme.sidebarBg);
    root.style.setProperty('--ui-bg', theme.uiBg);
    root.style.setProperty('--card-bg', theme.cardBg);
    root.style.setProperty('--subtle-bg', theme.subtleBg);
    root.style.setProperty('--chart-grid', theme.chartGrid);
    root.style.setProperty('--accent-color', theme.accentColor);
    root.style.setProperty('--text-primary', theme.textPrimary);
    root.style.setProperty('--text-secondary', theme.textSecondary);
    root.style.setProperty('--border-color', theme.borderColor);
    root.style.setProperty('--sidebar-text', theme.sidebarText || 'inherit');
    root.style.setProperty('--sidebar-text-secondary', theme.sidebarTextSecondary || 'inherit');
    
    const hexToRgb = (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : null;
    };
    
    const uiRgb = hexToRgb(theme.uiBg);
    if (uiRgb) root.style.setProperty('--ui-bg-rgb', uiRgb);
    
    localStorage.setItem('app-theme', JSON.stringify(theme));
  }, [theme]);

  const applyTemplate = (templateId) => {
    const template = THEMES.find(t => t.id === templateId) || THEMES[0];
    setTheme(template);
  };

  const resetTheme = () => {
    setTheme(DEFAULT_THEME);
  };

  return (
    <ThemeContext.Provider value={{ theme, applyTemplate, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
