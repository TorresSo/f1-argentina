import { countryToISO, nationalityToISO } from './countries';

describe('countries', () => {
  it('mapea nacionalidades comunes', () => {
    expect(nationalityToISO('Argentine')).toBe('AR');
    expect(nationalityToISO('British')).toBe('GB');
    expect(nationalityToISO('Dutch')).toBe('NL');
    expect(nationalityToISO('Monegasque')).toBe('MC');
  });

  it('devuelve UN para nacionalidad desconocida o vacía', () => {
    expect(nationalityToISO('Atlantean')).toBe('UN');
    expect(nationalityToISO(undefined)).toBe('UN');
  });

  it('mapea países comunes y los alias frecuentes', () => {
    expect(countryToISO('Italy')).toBe('IT');
    expect(countryToISO('USA')).toBe('US');
    expect(countryToISO('United States')).toBe('US');
    expect(countryToISO('UK')).toBe('GB');
    expect(countryToISO('UAE')).toBe('AE');
  });
});
