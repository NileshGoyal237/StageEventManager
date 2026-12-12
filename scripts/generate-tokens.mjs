import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tokensPath = path.join(root, 'designtoken.json');
const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));

// 1. Generate src/styles/tokens.css
const cssLines = [
  '/* AUTO-GENERATED FROM designtoken.json — DO NOT EDIT DIRECTLY */',
  ':root {',
  '  /* Colors */',
];

for (const [key, val] of Object.entries(tokens.color)) {
  cssLines.push(`  --color-${key}: ${val.$value};`);
}

cssLines.push('');
cssLines.push('  /* Typography */');
cssLines.push(`  --font-sans: ${tokens.font.family.sans.$value};`);
for (const [key, val] of Object.entries(tokens.font.weight)) {
  cssLines.push(`  --font-weight-${key}: ${val.$value};`);
}
for (const [key, style] of Object.entries(tokens.font.style)) {
  cssLines.push(`  --text-${key}-size: ${style.size};`);
  cssLines.push(`  --text-${key}-line: ${style.lineHeight};`);
  cssLines.push(`  --text-${key}-weight: ${style.weight};`);
  cssLines.push(`  --text-${key}-tracking: ${style.letterSpacing};`);
}

cssLines.push('');
cssLines.push('  /* Spacing */');
for (const [key, val] of Object.entries(tokens.space)) {
  cssLines.push(`  --space-${key}: ${val.$value};`);
}

cssLines.push('');
cssLines.push('  /* Radii */');
for (const [key, val] of Object.entries(tokens.radius)) {
  cssLines.push(`  --radius-${key}: ${val.$value};`);
}

cssLines.push('');
cssLines.push('  /* Borders */');
for (const [key, val] of Object.entries(tokens.border)) {
  cssLines.push(`  --border-${key}: ${val.$value};`);
}

cssLines.push('');
cssLines.push('  /* Shadows */');
cssLines.push(`  --shadow-none: ${tokens.shadow.none.$value};`);

cssLines.push('');
cssLines.push('  /* Layout */');
cssLines.push(`  --layout-mobile-width: ${tokens.layout.mobile.width};`);
cssLines.push(`  --layout-mobile-px: ${tokens.layout.mobile.paddingX};`);
cssLines.push(`  --layout-mobile-section-gap: ${tokens.layout.mobile.sectionGap};`);
cssLines.push(`  --layout-mobile-card-gap: ${tokens.layout.mobile.cardGap};`);
cssLines.push(`  --layout-desktop-max-width: ${tokens.layout.desktop.maxWidth};`);
cssLines.push(`  --layout-desktop-px: ${tokens.layout.desktop.paddingX};`);
cssLines.push(`  --layout-desktop-section-gap: ${tokens.layout.desktop.sectionGap};`);
cssLines.push(`  --layout-desktop-card-gap: ${tokens.layout.desktop.cardGap};`);
cssLines.push(`  --touch-target: ${tokens.layout.touchTarget};`);

cssLines.push('');
cssLines.push('  /* Motion */');
cssLines.push(`  --motion-fast: ${tokens.motion.fast.$value};`);
cssLines.push(`  --motion-base: ${tokens.motion.base.$value};`);
cssLines.push(`  --motion-easing: ${tokens.motion.easing.$value};`);
cssLines.push('}');
cssLines.push('');

// Typography helper classes matching exact token styles
for (const [key, style] of Object.entries(tokens.font.style)) {
  cssLines.push(`.type-${key} {`);
  cssLines.push(`  font-size: var(--text-${key}-size);`);
  cssLines.push(`  line-height: var(--text-${key}-line);`);
  cssLines.push(`  font-weight: var(--text-${key}-weight);`);
  cssLines.push(`  letter-spacing: var(--text-${key}-tracking);`);
  if (style.textTransform) {
    cssLines.push(`  text-transform: ${style.textTransform};`);
  }
  cssLines.push('}');
}

fs.mkdirSync(path.join(root, 'src', 'styles'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'styles', 'tokens.css'), cssLines.join('\n') + '\n');

// 2. Generate tailwind.config.ts referencing CSS variables from tokens.css
const colorEntries = Object.keys(tokens.color)
  .map((k) => `        '${k}': 'var(--color-${k})',`)
  .join('\n');

const spaceEntries = Object.keys(tokens.space)
  .map((k) => `        '${k}': 'var(--space-${k})',`)
  .join('\n');

const radiusEntries = Object.keys(tokens.radius)
  .map((k) => `        '${k}': 'var(--radius-${k})',`)
  .join('\n');

const fontSizeEntries = Object.entries(tokens.font.style)
  .map(
    ([k]) =>
      `        '${k}': ['var(--text-${k}-size)', { lineHeight: 'var(--text-${k}-line)', letterSpacing: 'var(--text-${k}-tracking)', fontWeight: 'var(--text-${k}-weight)' }],`,
  )
  .join('\n');

const screenEntries = Object.entries(tokens.layout.breakpoints)
  .map(([k, v]) => `      ${k}: '${v}',`)
  .join('\n');

const twConfig = `// AUTO-GENERATED FROM designtoken.json — DO NOT EDIT DIRECTLY
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
${screenEntries}
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
${colorEntries}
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
${fontSizeEntries}
    },
    spacing: {
      '0': '0px',
      px: '1px',
${spaceEntries}
      '14': '56px',
      '60': '240px',
    },
    borderRadius: {
      none: '0px',
${radiusEntries}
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
`;

fs.writeFileSync(path.join(root, 'tailwind.config.ts'), twConfig);
console.log('Generated src/styles/tokens.css and tailwind.config.ts from designtoken.json');
