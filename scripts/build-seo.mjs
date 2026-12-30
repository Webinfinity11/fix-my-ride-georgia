// Use a single public inventory for Georgian and translated fallback pages.
// Keep Chromium in its own process so the prerender watchdog stays independent.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { syncAlternates } from './sitemap-alternates.mjs';
import { fetchPublicData, writeAllKaSeoShells } from './write-ka-seo-shells.mjs';
import { writeAllI18nSeoShells } from './write-i18n-seo-shells.mjs';

await syncAlternates(new URL('../dist/', import.meta.url));
const data = await fetchPublicData();
await writeAllKaSeoShells({ data });
execFileSync(process.execPath, [fileURLToPath(new URL('./prerender.mjs', import.meta.url))], { stdio: 'inherit' });
await writeAllI18nSeoShells({ data });
