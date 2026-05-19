import { describe, expect, it } from 'vitest';

import { normalizeDropoffAddressQuery } from '../../src/modules/trips/dropoff-address.service';

describe('trip dropoff address search helpers', () => {
  it('preserves street text while collapsing repeated whitespace', () => {
    expect(normalizeDropoffAddressQuery('  Av.  Colón   1234  ')).toBe('Av. Colón 1234');
  });
});
