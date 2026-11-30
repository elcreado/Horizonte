import { useLayoutEffect, useState } from 'react';

const storageKey = 'horizonte.theme';
const themes = ['system', 'light', 'dark'] as const;
type Theme = typeof themes[number];

function savedTheme(): Theme {
  try {
    const value = window.localStorage.getItem(storageKey);
    if (value === 'light' || value === 'dark') return value;
  } catch {
    // The selector also works when browser storage is disabled.
  }
  return 'system';
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(savedTheme);

  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme = theme;
      const resolved = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme;
      document.querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', resolved === 'dark' ? '#181a1d' : '#f4f5f6');
    };
    apply();
    if (theme === 'system') system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [theme]);

  function chooseTheme(next: Theme) {
    setTheme(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // The current choice stays active for this visit.
    }
  }

  return <label className="theme-control">Tema
    <select name="theme" value={theme} onChange={event => chooseTheme(event.target.value as Theme)}>
      <option value="system">Sistema</option>
      <option value="light">Claro</option>
      <option value="dark">Oscuro</option>
    </select>
  </label>;
}
