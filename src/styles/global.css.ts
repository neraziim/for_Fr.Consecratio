import { createGlobalTheme, globalStyle } from '@vanilla-extract/css';

const theme = createGlobalTheme(':root', {
  color: {
    primary: '#BC3E2F',
    dark: '#963126',
    accent: '#C86E5A',
    background: '#FFFBF7',
    surface: '#FFFFFF',
    border: '#F6DDDA',
    heading: '#4B1813',
    text: '#333333',
    muted: '#766963',
  },
});

const { color } = theme;
globalStyle('*, *::before, *::after', { boxSizing: 'border-box' });
globalStyle('body', {
  margin: 0,
  color: color.text,
  background: color.background,
  fontSize: 16,
  lineHeight: 1.65,
  fontFamily:
    'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  overflowWrap: 'anywhere',
});
globalStyle('main, header, footer', {
  width: 'min(100%, 550px)',
  marginInline: 'auto',
  paddingInline: 20,
});
globalStyle('main', { paddingBlock: '24px 52px', minHeight: '65vh' });
globalStyle('header', { paddingTop: 16 });
globalStyle('footer', {
  paddingBlock: '16px 32px',
  borderTop: `1px solid ${color.border}`,
  color: color.muted,
});
globalStyle('nav, .actions', {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8,
});
globalStyle('h1, h2, h3, legend', {
  color: color.heading,
  lineHeight: 1.3,
  fontWeight: 700,
});
globalStyle('h1', {
  fontSize: 30,
  margin: '0 0 16px',
  letterSpacing: '-0.045em',
});
globalStyle('h2', {
  fontSize: 24,
  margin: '0 0 12px',
  letterSpacing: '-0.035em',
});
globalStyle('h3', { fontSize: 16, margin: '0 0 8px' });
globalStyle('p', { margin: '0 0 16px' });
globalStyle('p:last-child', { marginBottom: 0 });
globalStyle('section + section, section + form, form + section', {
  marginTop: 10,
});
globalStyle('a', { color: color.dark, fontWeight: 650 });
globalStyle('button, input, select', {
  font: 'inherit',
  color: 'inherit',
  minWidth: 0,
});
globalStyle('button, a.button, nav a', {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 44,
  padding: '2px 12px',
  borderRadius: 10,
  textDecoration: 'none',
  cursor: 'pointer',
  fontWeight: 600,
});
globalStyle('button, a.button', {
  background: color.surface,
  color: color.dark,
  border: `1px solid ${color.accent}`,
});
globalStyle('button.primary, a.primary', {
  background: color.primary,
  color: color.surface,
  borderColor: color.primary,
});
globalStyle('button:disabled, input:disabled', {
  opacity: 0.6,
  cursor: 'not-allowed',
});
globalStyle(':focus-visible', {
  outline: `3px solid ${color.dark}`,
  outlineOffset: 3,
});
globalStyle('input:not([type=checkbox]), select', {
  width: '100%',
  minHeight: 24,
  border: `1px solid ${color.muted}`,
  borderRadius: 10,
  background: color.surface,
  padding: '8px 12px',
});
globalStyle('label, legend', { fontWeight: 650 });
globalStyle('fieldset', {
  minWidth: 0,
  padding: 0,
  margin: '16px 0',
  border: 0,
});
globalStyle('legend', { padding: 0, marginBottom: 8 });
globalStyle('.field', { display: 'grid', gap: 6, marginBottom: 12 });
globalStyle('.check', {
  display: 'flex',
  alignItems: 'center',
  minHeight: 36,
  gap: 10,
});
globalStyle('.check input', {
  width: 20,
  height: 20,
  accentColor: color.dark,
  flexShrink: 0,
});
globalStyle('.card', {
  background: color.surface,
  border: `1px solid ${color.border}`,
  borderRadius: 8,
  padding: 18,
});
globalStyle('.hero', {
  padding: '20px 0 16px',
  borderTop: `3px solid ${color.accent}`,
});
globalStyle('.hero-emblem', { display: 'block' });
globalStyle('.muted', { color: color.muted });
globalStyle('.feedback', {
  marginBlock: 12,
  padding: 12,
  borderRadius: 10,
  background: color.background,
  color: color.dark,
});
globalStyle('dl', { margin: 0 });
globalStyle('dl div', {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: 10,
  paddingBlock: 7,
});
globalStyle('dl div + div', { borderTop: `1px solid ${color.border}` });
globalStyle('dd', {
  margin: 0,
  fontWeight: 750,
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right',
  color: color.heading,
});
globalStyle('.counts', {
  display: 'grid',
  gridTemplateColumns: '48px minmax(0, 1fr) 48px auto',
  gap: 6,
});
globalStyle('.counts input', { textAlign: 'center', paddingInline: 4 });
globalStyle('.prayer', {
  paddingBlock: 12,
  borderBottom: `1px solid ${color.border}`,
});
globalStyle('.prayer label', { display: 'block', marginBottom: 5 });
globalStyle('.submit', { marginTop: 16 });
globalStyle('ul.history', { paddingInlineStart: 20, marginBottom: 0 });

globalStyle('.dashboard-heading', {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  marginBottom: 4,
});
globalStyle('.dashboard-heading h2', { margin: 0 });
globalStyle('.dashboard-grid', {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: 8,
  alignItems: 'start',
});
globalStyle('.dashboard-group', {
  minWidth: 0,
  background: color.surface,
  border: `1px solid ${color.border}`,
  borderRadius: 4,
});
globalStyle('.dashboard-group summary', {
  minHeight: 48,
  padding: '10px 10px 8px',
  cursor: 'pointer',
  color: color.heading,
});
globalStyle('.dashboard-group summary span', { display: 'block' });
globalStyle('.dashboard-group dl', { padding: '0 10px 8px' });
globalStyle('.dashboard-group dl div', { flexWrap: 'wrap', gap: '0 6px' });
globalStyle('.dashboard-group dd', {
  marginInlineStart: 'auto',
  maxWidth: '100%',
});

globalStyle('.pin-change summary', {
  minHeight: 48,
  paddingBlock: 10,
  color: color.heading,
  fontWeight: 750,
  cursor: 'pointer',
});
