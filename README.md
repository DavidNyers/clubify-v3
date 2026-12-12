# CLUBIFY 2.0 — Cross-Platform Nightlife App (Web + Android + iOS)

Moderne, Mobile-First Fullstack-App aus **einer einzigen TypeScript-Codebase**:
- **Frontend & Apps (`apps/web`):** React 19 + Vite 6 + Tailwind CSS v4 + Capacitor 7 (Web / PWA / Android / iOS)
- **Backend (`apps/api`):** Hono + Drizzle ORM + SQLite / LibSQL (lokale Datei oder gehostet auf Turso)
- **Shared (`packages/shared`):** Typen, Zod-Schemas, Revenue-Split-Logik & 5 Sprachen (`de`, `en`, `es`, `it`, `fr`)

## Schnellstart (Lokal)

```bash
npm install
npm run dev
```
- **Web App:** `http://localhost:5173`
- **API:** `http://localhost:3010/api/v1/health`
- **Demo-Accounts (Passwort: `password`):**
  - Admin: `david@clubify.test`
  - Organizer: `club@clubify.test`
  - Door Staff: `staff@clubify.test`
  - Promoter: `promoter@clubify.test`
  - Moderator: `mod@clubify.test`
  - Gast: `user@clubify.test`

## SQLite günstig hosten (0 € oder ~4,50 €/Monat)

### Option A: 0 € / Monat (Turso + Cloudflare Pages)
1. Kostenlose SQLite/LibSQL-Datenbank bei [Turso](https://turso.tech) anlegen.
2. In `.env` setzen:
   ```env
   DATABASE_URL=libsql://deine-db.turso.io
   DATABASE_AUTH_TOKEN=...
   ```
3. `apps/web/dist` kostenlos auf **Cloudflare Pages** deployen.

### Option B: ~4,50 € / Monat (Hetzner Cloud VPS, EU/DSGVO)
SQLite läuft im WAL-Modus direkt auf der SSD (`DATABASE_URL=file:./data/clubify.db`) — null Latenz, 20 TB Traffic inklusive.

## Android & iOS App bauen (Capacitor)

```bash
# 1. Production Build + Native Sync
npm run cap:sync

# 2. Android Projekt erzeugen & in Android Studio öffnen
npm run cap:android --workspace=@clubify/web
npx cap open android --prefix apps/web

# 3. iOS Projekt erzeugen & in Xcode öffnen (macOS)
npm run cap:ios --workspace=@clubify/web
npx cap open ios --prefix apps/web
```

> Hinweis: Für Native App Builds in `.env` die echte HTTPS-API-URL als `VITE_API_URL=https://api.deinedomain.at` eintragen.
