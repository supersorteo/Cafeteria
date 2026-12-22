import { bestOn } from '../site-format';

const FALLBACK = '#FF5C39';
const DARK = '#16121A';

export function initialOf(name: string): string {
  const letter = Array.from(name.trim()).find(char => /\p{L}|\p{N}/u.test(char));
  return (letter ?? '?').toUpperCase();
}

export function monogramIcon(name: string, color: string | null | undefined): string {
  const background = color && /^#[0-9a-f]{6}$/i.test(color) ? color : FALLBACK;
  const foreground = bestOn(background, DARK) === '255 255 255' ? '#FFFFFF' : DARK;
  const letter = initialOf(name).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${background}"/>` +
    `<text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif" font-size="38" font-weight="700" fill="${foreground}">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function monogramPng(name: string, color: string | null | undefined): string {
  const background = color && /^#[0-9a-f]{6}$/i.test(color) ? color : FALLBACK;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 180;
    const context = canvas.getContext('2d');
    if (!context) {
      return monogramIcon(name, color);
    }
    context.fillStyle = background;
    context.fillRect(0, 0, 180, 180);
    context.fillStyle = bestOn(background, DARK) === '255 255 255' ? '#FFFFFF' : DARK;
    context.font = '700 108px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(initialOf(name), 90, 94);
    return canvas.toDataURL('image/png');
  } catch {
    return monogramIcon(name, color);
  }
}
