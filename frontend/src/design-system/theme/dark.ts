import { DARK_COLORS } from '../tokens/colors';
import { SHADOWS } from '../tokens/shadows';
import type { ThemeDefinition } from './light';

export const darkTheme: ThemeDefinition = {
  mode: 'dark',
  colors: DARK_COLORS,
  shadows: SHADOWS.dark,
};
