import crypto from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AppVariables } from '../middleware/auth.js';

export const walletRoutes = new Hono<{ Variables: AppVariables }>();

const walletPassRequestSchema = z.object({
  kind: z.enum(['ticket', 'alliance']),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(200).optional().default(''),
  holderName: z.string().min(1).max(120),
  qrValue: z.string().min(1).max(256),
  dateLabel: z.string().max(120).optional(),
  locationLabel: z.string().max(160).optional(),
  badge: z.string().max(60).optional(),
});

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function getGoogleWalletConfig() {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID?.trim();
  const clientEmail = process.env.GOOGLE_WALLET_CLIENT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_WALLET_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();
  if (!issuerId || !clientEmail || !privateKey) return null;
  return { issuerId, clientEmail, privateKey };
}

function getAppleWalletConfig() {
  const passTypeId = process.env.APPLE_PASS_TYPE_ID?.trim();
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const certPem = process.env.APPLE_PASS_CERT_PEM?.trim();
  const keyPem = process.env.APPLE_PASS_KEY_PEM?.trim();
  if (!passTypeId || !teamId || !certPem || !keyPem) return null;
  return { passTypeId, teamId, certPem, keyPem };
}

walletRoutes.get('/status', (c) => {
  return c.json({
    googleConfigured: Boolean(getGoogleWalletConfig()),
    appleConfigured: Boolean(getAppleWalletConfig()),
  });
});

/**
 * Generates an official RS256-signed Google Wallet "Save to Google Wallet" URL
 * (https://pay.google.com/gp/v/save/<jwt>) using Node's native crypto module.
 */
walletRoutes.post('/google', async (c) => {
  const parsed = walletPassRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Ungültige Pass-Daten.' }, 400);
  }

  const cfg = getGoogleWalletConfig();
  if (!cfg) {
    return c.json(
      {
        configured: false,
        saveUrl: null,
        message:
          'Google Wallet Service Account (GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_CLIENT_EMAIL, GOOGLE_WALLET_PRIVATE_KEY) ist noch nicht konfiguriert.',
      },
      200
    );
  }

  const d = parsed.data;
  const safeId = d.qrValue.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
  const classSuffix = d.kind === 'alliance' ? 'clubify_alliance_pass_v1' : 'clubify_event_ticket_v1';
  const classId = `${cfg.issuerId}.${classSuffix}`;
  const objectId = `${cfg.issuerId}.${safeId}`;
  const appUrl = (process.env.APP_URL || 'https://clubify-v3.vercel.app').replace(/\/$/, '');

  const genericObject = {
    id: objectId,
    classId,
    genericType: 'GENERIC_TYPE_UNSPECIFIED',
    hexBackgroundColor: '#0b0a16',
    cardTitle: {
      defaultValue: { language: 'de', value: 'CLUBIFY' },
    },
    subheader: {
      defaultValue: { language: 'de', value: d.badge || (d.kind === 'alliance' ? 'ALLIANCE VIP' : 'TICKET') },
    },
    header: {
      defaultValue: { language: 'de', value: d.title },
    },
    barcode: {
      type: 'QR_CODE',
      value: d.qrValue,
      alternateText: d.qrValue.slice(0, 20),
    },
    textModulesData: [
      { id: 'holder', header: 'Inhaber', body: d.holderName },
      ...(d.locationLabel ? [{ id: 'venue', header: 'Location', body: d.locationLabel }] : []),
      ...(d.dateLabel ? [{ id: 'date', header: 'Datum', body: d.dateLabel }] : []),
    ],
  };

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: cfg.clientEmail,
      aud: 'google',
      typ: 'savetowallet',
      iat: nowSec,
      origins: [appUrl, 'http://localhost:5173'],
      payload: {
        genericObjects: [genericObject],
      },
    })
  );

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = base64UrlEncode(signer.sign(cfg.privateKey));
  const jwt = `${header}.${payload}.${signature}`;

  return c.json({
    configured: true,
    saveUrl: `https://pay.google.com/gp/v/save/${jwt}`,
  });
});

/**
 * Checks Apple Wallet (.pkpass) signing readiness.
 * True Apple Wallet passes require an Apple Developer Pass Type ID certificate (.p12 / PEM + WWDR).
 */
walletRoutes.post('/apple', async (c) => {
  const parsed = walletPassRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Ungültige Pass-Daten.' }, 400);
  }

  const cfg = getAppleWalletConfig();
  if (!cfg) {
    return c.json(
      {
        configured: false,
        message:
          'Apple Wallet Pass-Zertifikat (APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_PASS_CERT_PEM, APPLE_PASS_KEY_PEM) ist noch nicht hinterlegt.',
      },
      200
    );
  }

  return c.json({ configured: true });
});
