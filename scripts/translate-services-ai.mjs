#!/usr/bin/env node
/**
 * Periodic AI Batch Translator for FixUp Mechanic Services (KA -> EN + RU).
 *
 * Mechanics create & edit services normally in Georgian without seeing extra fields.
 * Run this script periodically (or in CI / cron) to translate new or updated active
 * services into natural automotive English & Russian:
 *
 *   GEMINI_API_KEY=... npm run i18n:translate-services
 *   # or with OpenAI:
 *   OPENAI_API_KEY=... npm run i18n:translate-services
 *
 * Options:
 *   --dry-run        Preview translations without writing files or DB rows
 *   --limit=20       Translate at most N untranslated/updated services
 *   --batch=10       Services per AI call (default: 10)
 *   --retranslate    Re-translate all active services even if source_hash matches
 *
 * Outputs:
 *   1. Always updates `src/data/service-translations.json` (used instantly by frontend builds).
 *   2. If `SUPABASE_SERVICE_ROLE_KEY` is set, also upserts into `public.service_translations`
 *      so live production pages reflect new translations immediately without a redeploy.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://kwozniwtygkdoagjegom.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3puaXd0eWdrZG9hZ2plZ29tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg1OTQ2MjQsImV4cCI6MjA2NDE3MDYyNH0.2191d11-1111-1111-1111-111111111111';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const forceRetranslate = args.includes('--retranslate');
const limitArg = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);
const batchSize = Math.max(1, Math.min(25, Number(args.find((a) => a.startsWith('--batch='))?.split('=')[1] || 10)));

const jsonFile = new URL('../src/data/service-translations.json', import.meta.url);

function hashSource(name, description) {
  return createHash('sha1').update(`${name || ''}||${description || ''}`).digest('hex').slice(0, 16);
}

async function readSupabaseAnonKeyFromClientFile() {
  try {
    const clientTs = await readFile(new URL('../src/integrations/supabase/client.ts', import.meta.url), 'utf8');
    const match = clientTs.match(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/);
    return match ? match[0] : SUPABASE_ANON_KEY;
  } catch {
    return SUPABASE_ANON_KEY;
  }
}

async function callAiTranslateBatch(items) {
  const systemInstruction =
    'You are an expert Georgian-to-English and Georgian-to-Russian automotive translator for FixUp.ge (auto repair marketplace in Georgia). ' +
    'Translate each Georgian car service listing title (`name`) and `description` into natural, accurate automotive English (`name_en`, `description_en`) and Russian (`name_ru`, `description_ru`). ' +
    'Convert Georgian slang accurately (e.g. ხადავოი -> suspension / ходовая, კარობკა -> gearbox/transmission / КПП/АКПП, რულავოი -> steering rack / рулевая рейკა, ჟეშტიანჩიკი -> bodywork / кузовной ремонт, მალიარი -> car painting / покраска авто, პერემიჩკა -> jump start / прикурить авто). ' +
    'Keep phone numbers out of titles, preserve car brand/model names, and return ONLY a valid JSON array of objects: ' +
    '[{"id": number, "name_en": string, "name_ru": string, "description_en": string | null, "description_ru": string | null}].';

  const userPayload = JSON.stringify(
    items.map((item) => ({
      id: item.id,
      category: item.service_categories?.name || '',
      city: item.city || '',
      name: item.name,
      description: item.description ? String(item.description).slice(0, 700) : null,
    })),
  );

  if (GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPayload }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
    const json = await res.json();
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    return JSON.parse(text);
  }

  if (OPENAI_API_KEY) {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `${systemInstruction} Wrap the array inside {"translations": [...]}.` },
          { role: 'user', content: userPayload },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${await res.text()}`);
    const json = await res.json();
    const parsed = JSON.parse(json.choices?.[0]?.message?.content || '{"translations":[]}');
    return Array.isArray(parsed) ? parsed : parsed.translations || [];
  }

  throw new Error('Set GEMINI_API_KEY or OPENAI_API_KEY to run AI batch service translation.');
}

async function main() {
  if (!GEMINI_API_KEY && !OPENAI_API_KEY) {
    console.log(
      '[i18n:translate-services] Usage: GEMINI_API_KEY=... npm run i18n:translate-services [-- --limit=20 --dry-run]',
    );
    process.exit(1);
  }

  const key = SUPABASE_SERVICE_ROLE_KEY || (await readSupabaseAnonKeyFromClientFile());
  const supabase = createClient(SUPABASE_URL, key, { auth: { persistSession: false } });

  const existingJson = existsSync(jsonFile) ? JSON.parse(await readFile(jsonFile, 'utf8')) : {};

  const { data: services, error } = await supabase
    .from('mechanic_services')
    .select('id, name, description, city, service_categories(name)')
    .eq('is_active', true)
    .order('id', { ascending: true })
    .range(0, 4999);

  if (error) throw error;

  const pending = (services || []).filter((s) => {
    if (forceRetranslate) return true;
    const prev = existingJson[String(s.id)];
    const currentHash = hashSource(s.name, s.description);
    return !prev || !prev.name_en || !prev.name_ru || prev.source_hash !== currentHash;
  });

  const target = limitArg > 0 ? pending.slice(0, limitArg) : pending;
  console.log(
    `[i18n:translate-services] Active services: ${services?.length || 0} | Need translation: ${pending.length} | Processing now: ${target.length}`,
  );

  if (!target.length) return;

  let translatedCount = 0;
  for (let i = 0; i < target.length; i += batchSize) {
    const chunk = target.slice(i, i + batchSize);
    const results = await callAiTranslateBatch(chunk);
    const byId = new Map(results.map((r) => [Number(r.id), r]));
    const dbRows = [];

    for (const item of chunk) {
      const tr = byId.get(Number(item.id));
      if (!tr?.name_en || !tr?.name_ru) continue;
      const source_hash = hashSource(item.name, item.description);
      const entry = {
        name_en: String(tr.name_en).trim(),
        name_ru: String(tr.name_ru).trim(),
        description_en: tr.description_en ? String(tr.description_en).trim() : null,
        description_ru: tr.description_ru ? String(tr.description_ru).trim() : null,
        source_hash,
      };
      existingJson[String(item.id)] = entry;
      dbRows.push({
        service_id: item.id,
        ...entry,
        translated_at: new Date().toISOString(),
      });
      translatedCount++;
    }

    if (dryRun) {
      console.log('[dry-run] Sample batch output:', dbRows.slice(0, 2));
    } else {
      await writeFile(jsonFile, `${JSON.stringify(existingJson, null, 2)}\n`);
      if (SUPABASE_SERVICE_ROLE_KEY && dbRows.length) {
        const { error: upsertErr } = await supabase
          .from('service_translations')
          .upsert(dbRows, { onConflict: 'service_id' });
        if (upsertErr) {
          console.warn('[i18n:translate-services] Supabase upsert skipped/warning:', upsertErr.message);
        }
      }
      console.log(`[i18n:translate-services] Saved ${translatedCount}/${target.length} translations...`);
    }
  }

  console.log(`[i18n:translate-services] Done! Translated ${translatedCount} services into EN & RU.`);
}

await main();
