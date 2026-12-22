import { TEMPLATES, TERRAZA_PALETTE, resolvePalette, resolveTemplate } from './template-registry';

const theme = { primaryColor: '#112233', accentColor: '#445566' };

describe('template registry', () => {
  it('should fall back to terraza for missing or unknown templates', () => {
    expect(resolveTemplate(undefined)).toBe('terraza');
    expect(resolveTemplate(null)).toBe('terraza');
    expect(resolveTemplate('otra')).toBe('terraza');
    expect(resolveTemplate('nocturna')).toBe('nocturna');
  });

  it('should keep the saved colors on terraza and fill the missing ones with its defaults', () => {
    const palette = resolvePalette('terraza', { ...theme, backgroundColor: '#ABCDEF' });
    expect(palette.primaryColor).toBe('#112233');
    expect(palette.backgroundColor).toBe('#ABCDEF');
    expect(palette.footerColor).toBe(TERRAZA_PALETTE.footerColor);
  });

  it('should use the template palette when the business never customized a color', () => {
    const palette = resolvePalette('nocturna', {
      primaryColor: '#e4572e',
      accentColor: '#17bebb',
      backgroundColor: '#FFF6EC',
      headingColor: '#3d1d2e',
    });
    expect(palette).toEqual(TEMPLATES.nocturna.palette);
  });

  it('should respect colors that differ from the terraza defaults on other templates', () => {
    const palette = resolvePalette('fresca', { ...theme, backgroundColor: '#101010' });
    expect(palette.primaryColor).toBe('#112233');
    expect(palette.accentColor).toBe('#445566');
    expect(palette.backgroundColor).toBe('#101010');
    expect(palette.headingColor).toBe(TEMPLATES.fresca.palette.headingColor);
  });
});
