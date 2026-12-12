// AUTO-GENERATED FROM designtoken.json — DO NOT EDIT DIRECTLY
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
        'ink': 'var(--color-ink)',
        'sand': 'var(--color-sand)',
        'bg': 'var(--color-bg)',
        'on-ink': 'var(--color-on-ink)',
        'on-sand': 'var(--color-on-sand)',
        'ink-60': 'var(--color-ink-60)',
        'ink-45': 'var(--color-ink-45)',
        'ink-25': 'var(--color-ink-25)',
        'ink-15': 'var(--color-ink-15)',
        'on-ink-60': 'var(--color-on-ink-60)',
        'on-ink-20': 'var(--color-on-ink-20)',
        'sand-50': 'var(--color-sand-50)',
    },
    fontFamily: {
      sans: ['var(--font-sans)'],
    },
    fontWeight: {
      regular: 'var(--font-weight-regular)',
      medium: 'var(--font-weight-medium)',
      semibold: 'var(--font-weight-semibold)',
    },
    fontSize: {
        'display-xl': ['var(--text-display-xl-size)', { lineHeight: 'var(--text-display-xl-line)', letterSpacing: 'var(--text-display-xl-tracking)', fontWeight: 'var(--text-display-xl-weight)' }],
        'display': ['var(--text-display-size)', { lineHeight: 'var(--text-display-line)', letterSpacing: 'var(--text-display-tracking)', fontWeight: 'var(--text-display-weight)' }],
        'h2': ['var(--text-h2-size)', { lineHeight: 'var(--text-h2-line)', letterSpacing: 'var(--text-h2-tracking)', fontWeight: 'var(--text-h2-weight)' }],
        'card-title-lg': ['var(--text-card-title-lg-size)', { lineHeight: 'var(--text-card-title-lg-line)', letterSpacing: 'var(--text-card-title-lg-tracking)', fontWeight: 'var(--text-card-title-lg-weight)' }],
        'card-title': ['var(--text-card-title-size)', { lineHeight: 'var(--text-card-title-line)', letterSpacing: 'var(--text-card-title-tracking)', fontWeight: 'var(--text-card-title-weight)' }],
        'numeric-lg': ['var(--text-numeric-lg-size)', { lineHeight: 'var(--text-numeric-lg-line)', letterSpacing: 'var(--text-numeric-lg-tracking)', fontWeight: 'var(--text-numeric-lg-weight)' }],
        'countdown-xl': ['var(--text-countdown-xl-size)', { lineHeight: 'var(--text-countdown-xl-line)', letterSpacing: 'var(--text-countdown-xl-tracking)', fontWeight: 'var(--text-countdown-xl-weight)' }],
        'body': ['var(--text-body-size)', { lineHeight: 'var(--text-body-line)', letterSpacing: 'var(--text-body-tracking)', fontWeight: 'var(--text-body-weight)' }],
        'body-medium': ['var(--text-body-medium-size)', { lineHeight: 'var(--text-body-medium-line)', letterSpacing: 'var(--text-body-medium-tracking)', fontWeight: 'var(--text-body-medium-weight)' }],
        'caption': ['var(--text-caption-size)', { lineHeight: 'var(--text-caption-line)', letterSpacing: 'var(--text-caption-tracking)', fontWeight: 'var(--text-caption-weight)' }],
        'eyebrow': ['var(--text-eyebrow-size)', { lineHeight: 'var(--text-eyebrow-line)', letterSpacing: 'var(--text-eyebrow-tracking)', fontWeight: 'var(--text-eyebrow-weight)' }],
        'pill': ['var(--text-pill-size)', { lineHeight: 'var(--text-pill-line)', letterSpacing: 'var(--text-pill-tracking)', fontWeight: 'var(--text-pill-weight)' }],
        'button': ['var(--text-button-size)', { lineHeight: 'var(--text-button-line)', letterSpacing: 'var(--text-button-tracking)', fontWeight: 'var(--text-button-weight)' }],
    },
    spacing: {
      '0': '0px',
      px: '1px',
        '1': 'var(--space-1)',
        '2': 'var(--space-2)',
        '3': 'var(--space-3)',
        '4': 'var(--space-4)',
        '5': 'var(--space-5)',
        '6': 'var(--space-6)',
        '8': 'var(--space-8)',
        '10': 'var(--space-10)',
        '12': 'var(--space-12)',
        '16': 'var(--space-16)',
      '14': '56px',
      '60': '240px',
    },
    borderRadius: {
      none: '0px',
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)',
        'pill': 'var(--radius-pill)',
    },
    boxShadow: {
      none: 'var(--shadow-none)',
    },
    extend: {
      maxWidth: {
        container: 'var(--layout-desktop-max-width)',
      },
      minHeight: {
        touch: 'var(--touch-target)',
      },
      minWidth: {
        touch: 'var(--touch-target)',
      },
      transitionDuration: {
        fast: 'var(--motion-fast)',
        base: 'var(--motion-base)',
      },
      transitionTimingFunction: {
        editorial: 'var(--motion-easing)',
      },
    },
  },
  plugins: [],
};

export default config;
