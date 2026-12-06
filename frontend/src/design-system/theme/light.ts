import { LIGHT_COLORS, ThemeColorTokens } from '../tokens/colors';
import { SHADOWS } from '../tokens/shadows';

export interface ThemeDefinition {
  mode: 'light' | 'dark';
  colors: ThemeColorTokens;
  shadows: {
    panel: string;
    dropdown: string;
    modal: string;
  };
}

export const lightTheme: ThemeDefinition = {
  mode: 'light',
  colors: LIGHT_COLORS,
  shadows: SHADOWS.light,
};
