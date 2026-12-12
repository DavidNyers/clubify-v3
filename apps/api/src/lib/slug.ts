import crypto from 'node:crypto';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function uniqueSlug(base: string, existingSlugs: Set<string>): string {
  const root = slugify(base) || 'item';
  if (!existingSlugs.has(root)) return root;
  let i = 2;
  while (existingSlugs.has(`${root}-${i}`)) {
    i++;
  }
  return `${root}-${i}`;
}

export function randomToken(): string {
  return crypto.randomUUID();
}
