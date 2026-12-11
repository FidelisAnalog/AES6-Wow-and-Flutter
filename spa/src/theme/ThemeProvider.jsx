import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { ThemeProvider as MuiThemeProvider, createTheme, CssBaseline, ScopedCssBaseline, GlobalStyles } from '@mui/material';
import { CacheProvider } from '@emotion/react';
import { darkPalette, lightPalette } from './palettes.js';
import runtime, { isEmbedded } from '../config/runtime.js';
import { createScopedCache, EMBED_RESET } from '../embed/scopeStyles.js';

const STORAGE_KEY = 'themeMode';

const ThemeContext = createContext({ mode: 'dark', toggleTheme: () => {}, setTheme: () => {} });

export function useThemeMode() {
  return useContext(ThemeContext);
}

function getSystemMode() {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

/**
 * Resolve initial mode (priority: query param > localStorage > OS).
 * localStorage only stores when user has explicitly overridden the system default.
 */
function getInitialMode() {
  const params = new URLSearchParams(window.location.search);
  const qp = params.get('theme');
  if (qp === 'dark' || qp === 'light') return qp;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {}

  return getSystemMode();
}

/** Embed only: tooltips and other pop-ups are drawn inside the mount, not at the end of the host's <body>. */
const portalContainer = () => runtime.portalContainer;
/**
 * Embed only: no <h1>-<h6> tags. Sites commonly size bare heading tags with !important (Just the Docs
 * does), and no rule of ours can outrank that. The app's headings are drawn as <div>s styled the same;
 * the one real heading, in Header.jsx, keeps its meaning through role="heading".
 */
const NO_HEADING_TAGS = {
  h1: 'div', h2: 'div', h3: 'div', h4: 'div', h5: 'div', h6: 'div',
  subtitle1: 'div', subtitle2: 'div',
  body1: 'p', body2: 'p', inherit: 'p',
};
const EMBED_COMPONENTS = {
  MuiTypography: { defaultProps: { variantMapping: NO_HEADING_TAGS } },
  MuiPopper: { defaultProps: { container: portalContainer } },
  MuiPopover: { defaultProps: { container: portalContainer } },
  MuiModal: { defaultProps: { container: portalContainer } },
};

export default function ThemeProvider({ children }) {
  // Embedded in another site's page: dark only, and nothing page-wide (no stored choice, no shortcut,
  // no messages, no styles on <body>). See src/embed.jsx.
  const embedded = isEmbedded();
  const [mode, setModeState] = useState(() => (embedded ? 'dark' : getInitialMode()));

  // Persist only when different from system; clear when matching system
  const persistMode = useCallback((m) => {
    try {
      if (m === getSystemMode()) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, m);
      }
    } catch {}
  }, []);

  const setTheme = useCallback((m) => {
    if (m === 'system') {
      const os = getSystemMode();
      setModeState(os);
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    } else if (m === 'dark' || m === 'light') {
      setModeState(m);
      persistMode(m);
    }
  }, [persistMode]);

  const toggleTheme = useCallback(() => {
    setModeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      persistMode(next);
      return next;
    });
  }, [persistMode]);

  // Ctrl+Shift+T keyboard shortcut
  useEffect(() => {
    if (embedded) return undefined;
    const handler = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        toggleTheme();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggleTheme, embedded]);

  // postMessage override (highest priority at runtime)
  useEffect(() => {
    if (embedded) return undefined;
    const handler = (e) => {
      if (e.data?.type === 'setTheme') {
        setTheme(e.data.value);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [setTheme, embedded]);

  // OS preference change listener — only follow if no localStorage override
  useEffect(() => {
    if (embedded) return undefined;
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return undefined;
    const handler = (e) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return; // user overrode, don't follow OS
      } catch {}
      setModeState(e.matches ? 'light' : 'dark');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [embedded]);

  const theme = useMemo(
    () => {
      const palette = mode === 'dark' ? darkPalette : lightPalette;
      return createTheme({
        palette,
        components: {
          ...(palette.inputBackground ? {
            MuiOutlinedInput: {
              styleOverrides: { root: { backgroundColor: palette.inputBackground } },
            },
            MuiButton: {
              styleOverrides: { outlined: { backgroundColor: palette.inputBackground } },
            },
            MuiToggleButtonGroup: {
              styleOverrides: {
                root: { backgroundColor: palette.inputBackground },
              },
            },
          } : {}),
          ...(embedded ? EMBED_COMPONENTS : {}),
        },
      });
    },
    [mode, embedded],
  );

  // Embed only: the app's style rules are prefixed with the mount's id and kept inside the mount.
  const cache = useMemo(
    () => (embedded ? createScopedCache(runtime.scopeSelector, runtime.styleContainer) : null),
    [embedded],
  );

  const ctx = useMemo(() => ({ mode, toggleTheme, setTheme }), [mode, toggleTheme, setTheme]);

  const themed = (
    <MuiThemeProvider theme={theme}>
      {embedded ? (
        // The baseline (font, colours, background) goes on a wrapper instead of on <body>.
        <ScopedCssBaseline>
          <GlobalStyles styles={EMBED_RESET} />
          {children}
        </ScopedCssBaseline>
      ) : (
        <>
          <CssBaseline />
          {children}
        </>
      )}
    </MuiThemeProvider>
  );

  return (
    <ThemeContext.Provider value={ctx}>
      {cache ? <CacheProvider value={cache}>{themed}</CacheProvider> : themed}
    </ThemeContext.Provider>
  );
}
