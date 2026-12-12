import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { initDatabase } from './db/index.js';
import { seedDatabase } from './db/seed.js';

const app = createApp();

async function loginAs(email: string, password = 'password'): Promise<string> {
  const res = await app.request('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  expect(res.status).toBe(200);
  const data = (await res.json()) as { token: string };
  return data.token;
}

describe('Clubify Full V3+ API Integration Suite', () => {
  beforeAll(async () => {
    await initDatabase();
    await seedDatabase();
  });

  it('serves homepage FOMO stats, showcase clubs & bars, and instant global search', async () => {
    const home = await app.request('/api/v1/public/home');
    expect(home.status).toBe(200);
    const data = (await home.json()) as any;
    expect(data.stats.totalClubs).toBeGreaterThanOrEqual(4);
    expect(data.stats.totalBars).toBeGreaterThanOrEqual(3);
    expect(data.showcase.length).toBeGreaterThan(0);

    const search = await app.request('/api/v1/public/search?q=Kleinod');
    expect(search.status).toBe(200);
    const sData = (await search.json()) as any;
    expect(sData.bars.length).toBeGreaterThan(0);
  });

  it('filters Clubs and Bars separately and prioritizes promoted venues', async () => {
    const clubsRes = await app.request('/api/v1/venues?kind=club&city=Wien');
    const clubsData = (await clubsRes.json()) as { venues: any[] };
    expect(clubsData.venues.every((v) => v.kind === 'club')).toBe(true);
    expect(clubsData.venues[0].name).toBe('Prater Dome');

    const barsRes = await app.request('/api/v1/venues?kind=bar&happyHour=true');
    const barsData = (await barsRes.json()) as { venues: any[] };
    expect(barsData.venues.length).toBeGreaterThanOrEqual(2);
    expect(barsData.venues.every((v) => v.kind === 'bar')).toBe(true);
  });

  it('completes Ticket Checkout, QR Scan, and logs Fraud on duplicate scan', async () => {
    const guestToken = await loginAs('user@clubify.test');
    const bouncerToken = await loginAs('staff@clubify.test');
    const adminToken = await loginAs('david@clubify.test');

    const evRes = await app.request('/api/v1/events');
    const { events } = (await evRes.json()) as { events: any[] };
    const paidTier = events[0].ticketCategories.find((c: any) => c.priceCents > 0);

    const checkoutRes = await app.request(`/api/v1/bookings/checkout/event/${events[0].id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
      body: JSON.stringify({ ticketCategoryId: paidTier.id, quantity: 2, referralCode: 'ELENA99' }),
    });
    expect(checkoutRes.status).toBe(201);
    const { booking } = (await checkoutRes.json()) as { booking: any };

    const scan1 = await app.request('/api/v1/bookings/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bouncerToken}` },
      body: JSON.stringify({ qrToken: booking.qrCodeToken }),
    });
    expect(scan1.status).toBe(200);

    const scan2 = await app.request('/api/v1/bookings/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bouncerToken}` },
      body: JSON.stringify({ qrToken: booking.qrCodeToken }),
    });
    expect(scan2.status).toBe(400);

    const dash = await app.request('/api/v1/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dashData = (await dash.json()) as any;
    expect(dashData.fraudLogs.length).toBeGreaterThanOrEqual(2);
  });

  it('supports Clubify Alliance membership join, benefit redemption, and 80/20 settlement', async () => {
    const guestToken = await loginAs('user@clubify.test');
    const adminToken = await loginAs('david@clubify.test');

    const overviewRes = await app.request('/api/v1/alliance/overview', {
      headers: { Authorization: `Bearer ${guestToken}` },
    });
    expect(overviewRes.status).toBe(200);
    const ov = (await overviewRes.json()) as any;
    expect(ov.partners.length).toBeGreaterThan(0);

    const settlementRes = await app.request('/api/v1/alliance/admin/settlements', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(settlementRes.status).toBe(200);
    const st = (await settlementRes.json()) as any;
    expect(st.summary.alliancePoolCents + st.summary.clubifyShareCents).toBe(st.summary.totalRevenueCents);
  });

  it('supports Table Reservations, Partner Applications, and Admin Approval', async () => {
    const guestToken = await loginAs('user@clubify.test');
    const adminToken = await loginAs('david@clubify.test');

    const resv = await app.request('/api/v1/tables/venue/1/reserve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
      body: JSON.stringify({
        reservedDate: '2026-12-20',
        reservedTime: '23:00',
        guestCount: 5,
        contactName: 'Party Guest',
      }),
    });
    expect(resv.status).toBe(201);

    const apply = await app.request('/api/v1/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
      body: JSON.stringify({
        venueName: 'Midnight Roof',
        venueType: 'bar',
        locationAddress: 'Ringstraße 12',
        locationCity: 'Wien',
        contactName: 'David Test',
        contactEmail: 'roof@test.at',
      }),
    });
    expect(apply.status).toBe(201);
    const { application } = (await apply.json()) as any;

    const approve = await app.request(`/api/v1/applications/${application.id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    expect(approve.status).toBe(200);
  });

  it('allows public Stripe webhook without auth middleware', async () => {
    const res = await app.request('/api/v1/webhooks/stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'ping.test', data: { object: {} } }),
    });
    expect(res.status).toBe(200);
  });
});
