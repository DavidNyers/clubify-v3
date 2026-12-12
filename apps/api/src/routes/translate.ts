import { Hono } from 'hono';
import { LANGUAGES, type Language } from '@clubify/shared';
import { requireAuth, type AppVariables } from '../middleware/auth.js';

export const translateRoutes = new Hono<{ Variables: AppVariables }>();

// Fast nightlife fallback glossary if external MyMemory/DeepL API is unreachable or rate-limited
const PHRASE_REPLACEMENTS: Record<Exclude<Language, 'de'>, Array<[RegExp, string]>> = {
  en: [
    [/Gratis Eintritt/gi, 'Free Entry'],
    [/Freier Eintritt/gi, 'Free Entry'],
    [/bis (\d{2}:\d{2})\s*Uhr?/gi, 'until $1'],
    [/Uhr/gi, ''],
    [/Signature[- ]Cocktails/gi, 'Signature Cocktails'],
    [/alle Drinks/gi, 'all drinks'],
    [/auf alles/gi, 'off everything'],
    [/Willkommen/gi, 'Welcome'],
    [/Österreichs größter/gi, "Austria's largest"],
    [/Wiener Innenstadt/gi, 'Vienna city center'],
    [/Einlass/gi, 'Entry'],
    [/Gäste/gi, 'guests'],
    [/Club/gi, 'Club'],
  ],
  es: [
    [/Gratis Eintritt/gi, 'Entrada gratis'],
    [/Freier Eintritt/gi, 'Entrada gratis'],
    [/bis (\d{2}:\d{2})\s*Uhr?/gi, 'hasta las $1'],
    [/Uhr/gi, 'h'],
    [/Signature[- ]Cocktails/gi, 'Cócteles de autor'],
    [/alle Drinks/gi, 'todas las bebidas'],
    [/auf alles/gi, 'en todo'],
    [/Willkommen/gi, 'Bienvenidos'],
    [/Einlass/gi, 'Entrada'],
    [/Gäste/gi, 'invitados'],
  ],
  it: [
    [/Gratis Eintritt/gi, 'Ingresso gratuito'],
    [/Freier Eintritt/gi, 'Ingresso gratuito'],
    [/bis (\d{2}:\d{2})\s*Uhr?/gi, 'fino alle $1'],
    [/Uhr/gi, ''],
    [/Signature[- ]Cocktails/gi, 'Cocktail d’autore'],
    [/alle Drinks/gi, 'tutti i drink'],
    [/auf alles/gi, 'su tutto'],
    [/Willkommen/gi, 'Benvenuti'],
    [/Einlass/gi, 'Ingresso'],
    [/Gäste/gi, 'ospiti'],
  ],
  fr: [
    [/Gratis Eintritt/gi, 'Entrée gratuite'],
    [/Freier Eintritt/gi, 'Entrée gratuite'],
    [/bis (\d{2}:\d{2})\s*Uhr?/gi, 'jusqu’à $1'],
    [/Uhr/gi, 'h'],
    [/Signature[- ]Cocktails/gi, 'Cocktails signature'],
    [/alle Drinks/gi, 'toutes les boissons'],
    [/auf alles/gi, 'sur tout'],
    [/Willkommen/gi, 'Bienvenue'],
    [/Einlass/gi, 'Entrée'],
    [/Gäste/gi, 'invités'],
  ],
};

async function translateSingleText(text: string, source: Language, target: Language): Promise<string> {
  const clean = text.trim();
  if (!clean || source === target) return clean;

  // 1. Optional DeepL API if configured
  const deeplKey = process.env.DEEPL_API_KEY;
  if (deeplKey) {
    try {
      const endpoint = deeplKey.endsWith(':fx')
        ? 'https://api-free.deepl.com/v2/translate'
        : 'https://api.deepl.com/v2/translate';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${deeplKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: [clean],
          source_lang: source.toUpperCase(),
          target_lang: target.toUpperCase(),
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (resp.ok) {
        const json: any = await resp.json();
        const out = json?.translations?.[0]?.text;
        if (out) return String(out);
      }
    } catch {
      // fall through to MyMemory
    }
  }

  // 2. Free MyMemory public translation API (0 € cost, no key required)
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 480))}&langpair=${source}|${target}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (resp.ok) {
      const json: any = await resp.json();
      const translated = json?.responseData?.translatedText;
      if (translated && typeof translated === 'string' && !translated.includes('MYMEMORY WARNING')) {
        return translated.trim();
      }
    }
  } catch {
    // fall through to deterministic phrasebook
  }

  // 3. Deterministic offline fallback
  if (target !== 'de') {
    let out = clean;
    for (const [rx, rep] of PHRASE_REPLACEMENTS[target]) {
      out = out.replace(rx, rep);
    }
    return out.trim();
  }
  return clean;
}

// POST /api/v1/translate — Auto-translate one or more fields into all 5 Clubify languages!
translateRoutes.post('/', requireAuth, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const sourceLang: Language = LANGUAGES.includes(body.sourceLang) ? body.sourceLang : 'de';
  const targetLangs: Language[] = Array.isArray(body.targetLangs)
    ? body.targetLangs.filter((l: any): l is Language => LANGUAGES.includes(l) && l !== sourceLang)
    : LANGUAGES.filter((l) => l !== sourceLang);
  const fields: Record<string, string> = body.fields && typeof body.fields === 'object' ? body.fields : {};

  const entries = Object.entries(fields).filter(([, val]) => typeof val === 'string' && val.trim().length > 0);
  if (entries.length === 0) {
    return c.json({ error: 'Bitte gib zuerst einen Text in der Ausgangssprache ein.' }, 400);
  }

  const result: Record<string, Record<string, string>> = {
    [sourceLang]: Object.fromEntries(entries.map(([k, v]) => [k, v.trim()])),
  };

  await Promise.all(
    targetLangs.map(async (lang) => {
      const langOut: Record<string, string> = {};
      for (const [fieldKey, val] of entries) {
        langOut[fieldKey] = await translateSingleText(val, sourceLang, lang);
      }
      result[lang] = langOut;
    })
  );

  return c.json({ translations: result, sourceLang, targetLangs });
});
