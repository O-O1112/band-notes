export const READER_FONT_SIZES = [22, 26, 30];

export const THEME_ORDER = ['dark', 'sepia', 'light'];

export const THEME_LABELS = {
  dark: '极简黑',
  sepia: '护眼暖纸',
  light: '晨光白',
};

export const THEME_PALETTES = {
  dark: {
    key: 'dark',
    label: '极简黑',
    bgCol: '#000000',
    cardCol: '#181a20',
    cardBorderCol: '#2a2d37',
    pinCardCol: '#1b2234',
    pinBorderCol: '#3b82f6',
    textCol: '#f8fafc',
    subCol: '#94a3b8',
    mutedCol: '#64748b',
    accentCol: '#3b82f6',
    accentTextCol: '#ffffff',
    chipBgCol: '#22252e',
    chipTextCol: '#cbd5e1',
    chipActiveBgCol: '#2563eb',
    chipActiveTextCol: '#ffffff',
    todoOpenCol: '#f8fafc',
    todoDoneCol: '#64748b',
    doneRowBg: '#141821',
    dangerBgCol: '#3b1620',
    dangerTextCol: '#fda4af',
    swatchCol: '#0f172a',
    catNoteBg: '#1e293b',
    catNoteFg: '#60a5fa',
    catTodoBg: '#102a24',
    catTodoFg: '#34d399',
    catCodeBg: '#2b2111',
    catCodeFg: '#fbbf24',
  },
  sepia: {
    key: 'sepia',
    label: '护眼暖纸',
    bgCol: '#f3e7ce',
    cardCol: '#faf1dd',
    cardBorderCol: '#dbc39b',
    pinCardCol: '#f5e4bd',
    pinBorderCol: '#b45309',
    textCol: '#2d2114',
    subCol: '#6e563d',
    mutedCol: '#8c7256',
    accentCol: '#b45309',
    accentTextCol: '#ffffff',
    chipBgCol: '#e9d6b3',
    chipTextCol: '#4a3723',
    chipActiveBgCol: '#b45309',
    chipActiveTextCol: '#ffffff',
    todoOpenCol: '#2d2114',
    todoDoneCol: '#8c7256',
    doneRowBg: '#efe1c2',
    dangerBgCol: '#f5d0c5',
    dangerTextCol: '#991b1b',
    swatchCol: '#f3e7ce',
    catNoteBg: '#ead8b8',
    catNoteFg: '#9a3412',
    catTodoBg: '#dce8d0',
    catTodoFg: '#166534',
    catCodeBg: '#f3dfb6',
    catCodeFg: '#b45309',
  },
  light: {
    key: 'light',
    label: '晨光白',
    bgCol: '#f3f5f8',
    cardCol: '#ffffff',
    cardBorderCol: '#dbe2ea',
    pinCardCol: '#eff6ff',
    pinBorderCol: '#2563eb',
    textCol: '#0f172a',
    subCol: '#475569',
    mutedCol: '#64748b',
    accentCol: '#2563eb',
    accentTextCol: '#ffffff',
    chipBgCol: '#e2e8f0',
    chipTextCol: '#334155',
    chipActiveBgCol: '#2563eb',
    chipActiveTextCol: '#ffffff',
    todoOpenCol: '#0f172a',
    todoDoneCol: '#94a3b8',
    doneRowBg: '#f1f5f9',
    dangerBgCol: '#fee2e2',
    dangerTextCol: '#b91c1c',
    swatchCol: '#ffffff',
    catNoteBg: '#dbeafe',
    catNoteFg: '#1d4ed8',
    catTodoBg: '#dcfce7',
    catTodoFg: '#15803d',
    catCodeBg: '#fef3c7',
    catCodeFg: '#b45309',
  },
};

export function getThemePalette(themeKey) {
  return THEME_PALETTES[themeKey] || THEME_PALETTES.dark;
}

export function nextThemeKey(current) {
  const idx = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
}

export function nextFontSize(current) {
  const idx = READER_FONT_SIZES.indexOf(Number(current));
  return READER_FONT_SIZES[(idx + 1) % READER_FONT_SIZES.length];
}
