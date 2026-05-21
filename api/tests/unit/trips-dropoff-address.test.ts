import { describe, expect, it } from 'vitest';

import { searchGeorefAddresses, searchStructuredAddresses } from '@car/integrations';
import { normalizeDropoffAddressQuery } from '../../src/modules/trips/dropoff-address.service';

describe('trip dropoff address search helpers', () => {
  it('preserves street text while collapsing repeated whitespace', () => {
    expect(normalizeDropoffAddressQuery('  Av.  Colón   1234  ')).toBe('Av. Colón 1234');
  });

  it('falls back to free-form geocoding when structured address search misses house numbers', async () => {
    const fetchCalls: string[] = [];
    const originalFetch = globalThis.fetch;

    globalThis.fetch = (async (url) => {
      const urlString = String(url);
      fetchCalls.push(urlString);

      if (fetchCalls.length === 1) {
        return new Response(JSON.stringify([]), { status: 200 });
      }

      return new Response(
        JSON.stringify([
          {
            place_id: 123,
            display_name: 'Av. Santa Fe 3200, Palermo, CABA, Argentina',
            lat: '-34.589',
            lon: '-58.414',
            address: {
              road: 'Av. Santa Fe',
              house_number: '3200',
              city: 'Buenos Aires',
              state: 'Ciudad Autónoma de Buenos Aires',
              country_code: 'ar',
            },
          },
        ]),
        { status: 200 },
      );
    }) as typeof fetch;

    try {
      const results = await searchStructuredAddresses(
        { baseUrl: 'https://geocoder.test', email: 'test@example.com' },
        {
          street: 'Av. Santa Fe 3200',
          city: 'Buenos Aires',
          state: 'Ciudad Autónoma de Buenos Aires',
          countryCode: 'AR',
        },
      );

      expect(fetchCalls).toHaveLength(2);
      expect(new URL(fetchCalls[0]).searchParams.get('street')).toBe('Av. Santa Fe 3200');
      expect(new URL(fetchCalls[1]).searchParams.get('q')).toBe(
        'Av. Santa Fe 3200, Buenos Aires, Ciudad Autónoma de Buenos Aires',
      );
      expect(results[0]).toMatchObject({
        label: 'Av. Santa Fe 3200',
        houseNumber: '3200',
        countryCode: 'AR',
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('uses Georef for production Argentina street and house-number coordinates', async () => {
    const fetchCalls: string[] = [];
    const originalFetch = globalThis.fetch;

    globalThis.fetch = (async (url) => {
      fetchCalls.push(String(url));
      const searchParams = new URL(String(url)).searchParams;

      if (fetchCalls.length === 1) {
        return new Response(JSON.stringify({ direcciones: [] }), { status: 200 });
      }

      return new Response(
        JSON.stringify({
          direcciones: [
            {
              altura: { valor: 1515 },
              calle: { nombre: 'OLAZABAL' },
              nomenclatura: 'OLAZABAL 1515, Ciudad Autónoma de Buenos Aires',
              ubicacion: { lat: -34.562806, lon: -58.454774 },
              localidad_censal: { nombre: 'Ciudad Autónoma de Buenos Aires' },
              provincia: { nombre: 'Ciudad Autónoma de Buenos Aires' },
            },
          ],
          parametros: {
            direccion: searchParams.get('direccion'),
          },
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    try {
      const results = await searchGeorefAddresses(
        { baseUrl: 'https://georef.test' },
        {
          address: 'olazabal 1515',
          city: 'Buenos Aires',
          state: 'Ciudad Autónoma de Buenos Aires',
        },
      );

      expect(fetchCalls).toHaveLength(2);
      expect(new URL(fetchCalls[0]).searchParams.get('direccion')).toBe('olazabal 1515');
      expect(new URL(fetchCalls[0]).searchParams.get('localidad')).toBe('Buenos Aires');
      expect(new URL(fetchCalls[1]).searchParams.get('direccion')).toBe(
        'olazabal 1515, Buenos Aires, Ciudad Autónoma de Buenos Aires',
      );
      expect(results[0]).toMatchObject({
        label: 'Olazabal 1515',
        streetName: 'Olazabal',
        displayName: 'Olazabal 1515, Ciudad Autónoma de Buenos Aires',
        houseNumber: '1515',
        latitude: -34.562806,
        longitude: -58.454774,
        countryCode: 'AR',
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
