import { describe, expect, it } from 'vitest';

import { loadNotificationCatalog } from '../../src/modules/notifications/catalog';

describe('notifications catalog parser', () => {
  it('loads markdown events and templates from NOTIFICATIONS.md', () => {
    const catalog = loadNotificationCatalog('../NOTIFICATIONS.md');

    expect(catalog.events.length).toBeGreaterThan(0);

    const firstEvent = catalog.events[0];
    expect(firstEvent).toBeDefined();
    expect(firstEvent?.key.length).toBeGreaterThan(0);
    expect(firstEvent?.templates.in_app?.title.length).toBeGreaterThan(0);
    expect(firstEvent?.templates.in_app?.body.length).toBeGreaterThan(0);
    expect(firstEvent?.defaultChannels.includes('in_app')).toBe(true);
    expect(firstEvent?.defaultChannels.includes('push')).toBe(true);
  });
});
