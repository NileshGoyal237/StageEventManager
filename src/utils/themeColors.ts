export interface ThemeColors {
  ink: string;
  sand: string;
  bg: string;
  onInk: string;
}

export function getThemeColors(): ThemeColors {
  if (typeof window === 'undefined') {
    return {
      ink: 'rgb(23, 15, 16)',
      sand: 'rgb(210, 208, 178)',
      bg: 'rgb(224, 224, 224)',
      onInk: 'rgb(224, 224, 224)',
    };
  }
  const styles = window.getComputedStyle(document.documentElement);
  return {
    ink: styles.getPropertyValue('--color-ink').trim(),
    sand: styles.getPropertyValue('--color-sand').trim(),
    bg: styles.getPropertyValue('--color-bg').trim(),
    onInk: styles.getPropertyValue('--color-on-ink').trim(),
  };
}
