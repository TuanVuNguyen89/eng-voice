import type { Palette } from './tokens';

export function nativeScene(palette: Palette): {
  viewBox: string;
  base: string;
  clouds: { xml: string; slow: boolean }[];
};
