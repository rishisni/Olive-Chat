import type { Config } from 'tailwindcss';
import { tailwindExtend } from './src/theme/theme';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: tailwindExtend,
  },
} satisfies Config;
