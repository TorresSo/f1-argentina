/**
 * Mapeo nacionalidad/país (Ergast) → ISO-2.
 * Lo usamos para banderas en el front y para mostrar bandera del circuito.
 */
const NATIONALITY_TO_ISO: Record<string, string> = {
  // pilotos / equipos
  Argentine: 'AR', Argentinian: 'AR',
  Australian: 'AU',
  Austrian: 'AT',
  Belgian: 'BE',
  Brazilian: 'BR',
  British: 'GB',
  Canadian: 'CA',
  Chinese: 'CN',
  Danish: 'DK',
  Dutch: 'NL',
  Finnish: 'FI',
  French: 'FR',
  German: 'DE',
  Italian: 'IT',
  Japanese: 'JP',
  Mexican: 'MX',
  Monegasque: 'MC',
  'New Zealander': 'NZ',
  Polish: 'PL',
  Russian: 'RU',
  Spanish: 'ES',
  Swiss: 'CH',
  Thai: 'TH',
  American: 'US',
};

const COUNTRY_TO_ISO: Record<string, string> = {
  Argentina: 'AR',
  Australia: 'AU',
  Austria: 'AT',
  Azerbaijan: 'AZ',
  Bahrain: 'BH',
  Belgium: 'BE',
  Brazil: 'BR',
  Canada: 'CA',
  China: 'CN',
  France: 'FR',
  Germany: 'DE',
  Hungary: 'HU',
  India: 'IN',
  Italy: 'IT',
  Japan: 'JP',
  Korea: 'KR',
  Malaysia: 'MY',
  Mexico: 'MX',
  Monaco: 'MC',
  Morocco: 'MA',
  Netherlands: 'NL',
  Portugal: 'PT',
  Qatar: 'QA',
  Russia: 'RU',
  'Saudi Arabia': 'SA',
  Singapore: 'SG',
  'South Africa': 'ZA',
  Spain: 'ES',
  Sweden: 'SE',
  Switzerland: 'CH',
  Turkey: 'TR',
  UAE: 'AE',
  'United Arab Emirates': 'AE',
  UK: 'GB',
  'United Kingdom': 'GB',
  USA: 'US',
  'United States': 'US',
};

export function nationalityToISO(nat?: string): string {
  if (!nat) return 'UN';
  return NATIONALITY_TO_ISO[nat] ?? 'UN';
}

export function countryToISO(country?: string): string {
  if (!country) return 'UN';
  return COUNTRY_TO_ISO[country] ?? 'UN';
}
