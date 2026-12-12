/**
 * Clubify Vercel Build (Build Output API v3)
 * - Builds the Vite web app  -> .vercel/output/static
 * - Bundles the Hono API      -> .vercel/output/functions/api.func
 * One `git push` deploys Frontend + API together.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.vercel', 'output');
const funcDir = path.join(out, 'functions', 'api.func');

// Native packages that cannot be bundled and are copied with their deps instead.
const NATIVE_EXTERNALS = ['libsql'];

function log(msg) {
  console.log(`[clubify-build] ${msg}`);
}

function findPackageDir(name) {
  const candidates = [
    path.join(root, 'node_modules', name),
    path.join(root, 'apps', 'api', 'node_modules', name),
  ];
  return candidates.find((p) => fs.existsSync(path.join(p, 'package.json'))) || null;
}

function copyPackageTree(name, seen = new Set()) {
  if (seen.has(name)) return;
  seen.add(name);
  const src = findPackageDir(name);
  if (!src) return; // optional platform packages that are not installed on this OS
  const dest = path.join(funcDir, 'node_modules', name);
  fs.cpSync(src, dest, { recursive: true, dereference: true });
  const pkg = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8'));
  const deps = { ...(pkg.dependencies || {}), ...(pkg.optionalDependencies || {}) };
  for (const dep of Object.keys(deps)) copyPackageTree(dep, seen);
}

// 1. Clean
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(funcDir, { recursive: true });

// 2. Build Web (Vite)
log('Building web app...');
execSync('npm run build --workspace=@clubify/web', { cwd: root, stdio: 'inherit' });
fs.cpSync(path.join(root, 'apps', 'web', 'dist'), path.join(out, 'static'), { recursive: true });

// 3. Bundle API (Hono) into a single ESM file
log('Bundling API...');
await build({
  entryPoints: [path.join(root, 'apps', 'api', 'src', 'vercel.ts')],
  outfile: path.join(funcDir, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  external: [...NATIVE_EXTERNALS, 'bufferutil', 'utf-8-validate'],
  banner: {
    js: [
      "import { createRequire as __cfyCreateRequire } from 'node:module';",
      "import { fileURLToPath as __cfyFileURLToPath } from 'node:url';",
      "import { dirname as __cfyDirname } from 'node:path';",
      'const require = __cfyCreateRequire(import.meta.url);',
      'const __filename = __cfyFileURLToPath(import.meta.url);',
      'const __dirname = __cfyDirname(__filename);',
    ].join('\n'),
  },
  logLevel: 'info',
});

for (const name of NATIVE_EXTERNALS) copyPackageTree(name);

fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.mjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: false,
      supportsResponseStreaming: true,
      maxDuration: 60,
    },
    null,
    2,
  ),
);

// 4. Routing: API + uploads -> function, assets cached, SPA fallback
fs.writeFileSync(
  path.join(out, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api/(.*)$', dest: '/api' },
        { src: '^/uploads/(.*)$', dest: '/api' },
        { handle: 'filesystem' },
        {
          src: '^/assets/(.*)$',
          headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
          continue: true,
        },
        { src: '^/(.*)$', dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
);

log('Done -> .vercel/output');
