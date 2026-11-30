// theme.js — one place for all colours, spacing and fonts, so every screen looks consistent.
// Our own "Midnight Neon" style: deep navy table, amber + mint highlights, coral for danger.

export const colors = {
  bgTop: '#0E1028',
  bgBottom: '#1F1A4A',
  surface: '#22264A',
  surfaceLight: '#2E335F',
  border: '#3B4177',
  text: '#F4F5FF',
  muted: '#9AA0C9',
  amber: '#FFC24B',
  mint: '#4BE3AC',
  coral: '#FF5E7A',
  violet: '#8B7BFF',
  cardFace: '#FFFDF7',
  cardRed: '#E0384F',
  cardBlack: '#1E2240',
  cardBack: '#5B4BDB',
  cardBackDark: '#3A2DA8',
  overlay: 'rgba(5, 6, 20, 0.78)',
};

// Seat colours for players (index = seat number).
export const seatColors = ['#4BE3AC', '#FF8A5B', '#8B7BFF', '#FF5E7A', '#3EC7F5', '#FFC24B'];

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 14, lg: 20, xl: 28 };

export const font = {
  title: { fontSize: 34, fontWeight: '900', letterSpacing: 1, color: colors.text },
  h2: { fontSize: 20, fontWeight: '800', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 12, color: colors.muted },
};
