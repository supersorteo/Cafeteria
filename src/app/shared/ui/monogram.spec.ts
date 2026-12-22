import { initialOf, monogramIcon } from './monogram';

describe('monogramIcon', () => {
  const svg = (uri: string) => decodeURIComponent(uri.replace('data:image/svg+xml,', ''));

  it('should use the first letter of the business in its brand color', () => {
    const icon = svg(monogramIcon('café Luna', '#2340E0'));
    expect(icon).toContain('fill="#2340E0"');
    expect(icon).toContain('>C</text>');
  });

  it('should skip leading symbols and never inject markup', () => {
    expect(initialOf('  ¡<Bar>')).toBe('B');
    expect(initialOf('🍕')).toBe('?');
    expect(svg(monogramIcon('<&>', '#000000'))).toContain('>?</text>');
  });

  it('should pick a readable letter color and fall back for an invalid color', () => {
    expect(svg(monogramIcon('A', '#F5F5F5'))).toContain('fill="#16121A"');
    expect(svg(monogramIcon('A', 'rojo'))).toContain('fill="#FF5C39"');
  });
});
