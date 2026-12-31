import { loadModelHelpers } from './model-test-utils.mjs';
import test, { afterEach } from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import { countMapPoints } from './map-layer-counts.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

import { buildSync } from 'esbuild';

const bundle = buildSync({ entryPoints: ['src/lib/serviceSearch.ts'], bundle: true, write: false, format: 'esm' });
const searchUtils = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const clients = [];
afterEach(() => { for (const client of clients.splice(0)) client.clear(); });

// Exercise the real hook against controllable, out-of-order network responses.
function harness(initial) {
  const states = [];
  const requests = [];
  const notices = [];
  const react = {
    useState(initial) {
      const slot = states.length;
      states.push(initial);
      return [initial, value => { states[slot] = typeof value === 'function' ? value(states[slot]) : value; }];
    },
    useRef: current => ({ current }),
    useEffect() {},
    useCallback: callback => callback,
  };
  const supabase = {
    from(table) {
      let resolve;
      const response = new Promise(done => { resolve = done; });
      const calls = [];
      requests.push({ table, resolve, calls });
      const query = new Proxy({}, {
        get(_, key) {
          if (key === 'then') return response.then.bind(response);
          return (...args) => { calls.push([key, ...args]); return query; };
        },
      });
      return query;
    },
  };
  const queryClient = new QueryClient();
  clients.push(queryClient);
  const metadata = {};
  const metadataSource = ts.transpileModule(readFileSync(new URL('../src/lib/serviceMetadata.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(metadataSource, {
    exports: metadata,
    require(name) {
      if (name === '@/lib/queryClient') return { queryClient };
      if (name === '@/integrations/supabase/client') return { supabase };
      throw new Error(`Unexpected metadata dependency: ${name}`);
    },
  });
  const source = readFileSync(new URL('../src/hooks/useServices.ts', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(output, {
    exports,
    require(name) {
      if (name === '@/utils/serviceModels') return loadModelHelpers();
      if (name === '@/lib/serviceSearch') return searchUtils;
      if (name === 'react') return react;
      if (name === '@/hooks/useCatalogueState') return { useCatalogueState: react.useState, useCatalogueResume: () => ({ current: false }) };
      if (name === '@/utils/serviceRotation') {
        const helpers = {};
        vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../src/utils/serviceRotation.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { exports: helpers });
        return helpers;
      }
      if (name === '@/lib/serviceMetadata') return metadata;
      if (name === '@/integrations/supabase/client') return { supabase };
      if (name === 'sonner') return { toast: { error: message => notices.push(message) } };
      throw new Error(`Unexpected dependency: ${name}`);
    },
    AbortController,
    console: { log() {}, warn() {}, error() {} },
  });
  return { hook: exports.useServices(initial), metadata, queryClient, states, requests, notices };
}
const filters = { sortBy: 'newest', searchTerm: '', selectedCategory: 'all', selectedCity: null, selectedDistrict: null, selectedBrands: [], onSiteOnly: false, minRating: null };
const tick = () => new Promise(resolve => setImmediate(resolve));

test('categories and cities start together and publish independently', async () => {
  const h = harness();
  const pending = h.hook.fetchInitialData();
  assert.deepEqual(h.requests.map(r => r.table), ['service_categories', 'mechanic_services']);
  h.requests[1].resolve({ data: [{ city: 'თბილისი' }, { city: 'თბილისი' }], error: null });
  await tick();
  assert.equal(h.states[2].join(','), 'თბილისი');
  assert.equal(h.states[1].length, 0, 'cities render even while categories are pending');
  h.requests[0].resolve({ data: [{ id: 1, name: 'Test' }], error: null });
  await pending;
  assert.equal(h.states[1][0].id, 1);
});

test('a slower older search cannot replace the newer search or clear its spinner', async () => {
  const h = harness();
  const old = h.hook.fetchServices({ ...filters, selectedCity: 'ბათუმი' });
  const newer = h.hook.fetchServices({ ...filters, selectedCity: 'თბილისი' });
  const signal = request => request.calls.find(([method]) => method === 'abortSignal')[1];
  assert.equal(signal(h.requests[0]).aborted, true);
  assert.equal(signal(h.requests[1]).aborted, false);
  h.requests[0].resolve({ data: [{ id: 1 }], error: null, count: 1 });
  await old;
  assert.equal(h.states[4], true, 'newer search is still loading');
  assert.equal(h.states[0].length, 0);
  h.requests[1].resolve({ data: [{ id: 2 }], error: null, count: 1 });
  await newer;
  assert.equal(h.states[0][0].id, 2);
  assert.equal(h.states[4], false);
});

test('an obsolete failing search does not erase a successful newer result', async () => {
  const h = harness();
  const old = h.hook.fetchServices(filters);
  const newer = h.hook.fetchServices({ ...filters, selectedCity: 'თბილისი' });
  h.requests[1].resolve({ data: [{ id: 2 }], error: null, count: 1 });
  await newer;
  h.requests[0].resolve({ data: null, error: { message: 'Old request failed' }, count: null });
  await old;
  assert.equal(h.states[0][0].id, 2);
  assert.equal(h.notices.length, 0);
});

test('load more appends results and a new filter replaces the accumulated list', async () => {
  const h = harness();
  let pending = h.hook.fetchServices(filters);
  h.requests[0].resolve({ data: [{ id: 1 }], error: null, count: 50 });
  await pending;
  pending = h.hook.fetchServices(filters, 1);
  h.requests[1].resolve({ data: [{ id: 2 }], error: null, count: 50 });
  await pending;
  assert.equal(h.states[0].map(s => s.id).join(','), '1,2');
  pending = h.hook.fetchServices({ ...filters, selectedCity: 'ბათუმი' });
  h.requests[2].resolve({ data: [{ id: 3 }], error: null, count: 1 });
  await pending;
  assert.equal(h.states[0].map(s => s.id).join(','), '3');
  assert.equal(h.states[7], false, 'no more pages remain');
});

test('concurrent metadata users share one request and subsequent navigation uses fresh cache', async () => {
  const h = harness();
  const first = h.metadata.getPublicServiceCategories();
  const second = h.metadata.getPublicServiceCategories();
  assert.equal(h.requests.length, 1);
  h.requests[0].resolve({ data: [{ id: 1, name: 'Original', description: 'SEO' }], error: null });
  await Promise.all([first, second]);
  const cached = await h.metadata.getPublicServiceCategories();
  assert.equal(h.requests.length, 1);
  assert.equal(cached[0].description, 'SEO', 'category pages retain full metadata');
});

test('an admin category change invalidates cache; expired metadata is also refreshed', async () => {
  const h = harness();
  h.queryClient.setQueryData(['public-service-categories'], [{ id: 1, name: 'Old' }]);
  await h.metadata.invalidatePublicServiceCategories();
  let pending = h.metadata.getPublicServiceCategories();
  assert.equal(h.requests.length, 1);
  h.requests[0].resolve({ data: [{ id: 1, name: 'Updated' }], error: null });
  assert.equal((await pending)[0].name, 'Updated');
  h.queryClient.setQueryData(['public-service-categories'], [{ id: 1, name: 'Expired' }], { updatedAt: Date.now() - 61_000 });
  pending = h.metadata.getPublicServiceCategories();
  assert.equal(h.requests.length, 2);
  h.requests[1].resolve({ data: [{ id: 1, name: 'Fresh' }], error: null });
  assert.equal((await pending)[0].name, 'Fresh');
});

test('map tab counts use the same Point filtering as the datasets', () => {
  assert.equal(countMapPoints({ features: [
    { geometry: { type: 'Point', coordinates: [44, 41] } },
    { geometry: { type: 'Point', coordinates: [0, 0] } },
    { geometry: { type: 'LineString', coordinates: [] } },
    { geometry: null },
    { geometry: { type: 'Point' } },
  ] }), 2);
  const dataRoot = new URL('../public/data/', import.meta.url);
  assert.equal(countMapPoints(JSON.parse(readFileSync(new URL('fuel-stations.geojson', dataRoot)))), 559);
  assert.equal(countMapPoints(JSON.parse(readFileSync(new URL('chargers.geojson', dataRoot)))), 262);
});


test('seeded public listings refresh in the background without becoming skeletons', async () => {
  const h = harness({ services: [{ id: 5, name: 'Snapshot' }], totalCount: 1, hasMore: false });
  const pending = h.hook.fetchServices(filters, 0, { background: true });
  assert.equal(h.states[4], false);
  assert.equal(h.states[0][0].name, 'Snapshot');
  h.requests[0].resolve({ data: [{ id: 5, name: 'Fresh' }], count: 1, error: null });
  await pending;
  assert.equal(h.states[0][0].name, 'Fresh');
  assert.equal(h.states[4], false);
});

test('an offline background refresh retains the snapshot but explicit failed filters do not', async () => {
  const h = harness({ services: [{ id: 5 }], totalCount: 1, hasMore: false });
  const refresh = h.hook.fetchServices(filters, 0, { background: true });
  h.requests[0].resolve({ error: { message: 'Offline' } });
  await refresh;
  assert.equal(h.states[0][0].id, 5);
  const search = h.hook.fetchServices({ ...filters, searchTerm: 'Other' });
  assert.equal(h.states[4], true);
  h.requests[1].resolve({ error: { message: 'Offline' } });
  await search;
  assert.equal(h.states[0].length, 0);
  assert.equal(h.states[4], false);
});


test('complete brand lists keep services without coordinates; maps opt into coordinate filtering', async () => {
  const brand = harness();
  const brandRequest = brand.hook.fetchServices({ ...filters, selectedBrands: ['Toyota'] }, 0, { all: true });
  const request = brand.requests.find(r => r.table === 'mechanic_services');
  assert.equal(request.calls.some(([method, column]) => method === 'not' && ['latitude', 'longitude'].includes(column)), false);
  request.resolve({ data: [], count: 0, error: null });
  await brandRequest;
  const map = harness();
  const mapRequest = map.hook.fetchServices(filters, 0, { all: true, withCoordinates: true });
  const mapQuery = map.requests.find(r => r.table === 'mechanic_services');
  assert.equal(mapQuery.calls.filter(([method, column]) => method === 'not' && ['latitude', 'longitude'].includes(column)).length, 2);
  mapQuery.resolve({ data: [], count: 0, error: null });
  await mapRequest;
});

test('changing a complete brand list replaces the previous brand results', async () => {
  const h = harness();
  let pending = h.hook.fetchServices({ ...filters, selectedBrands: ['Ford'] }, 0, { all: true });
  h.requests.find(r => r.table === 'mechanic_services').resolve({ data: [{ id: 1, name: 'Ford service' }], count: 1, error: null });
  await pending;
  pending = h.hook.fetchServices({ ...filters, selectedBrands: ['Toyota'] }, 0, { all: true });
  h.requests.filter(r => r.table === 'mechanic_services').at(-1).resolve({ data: [{ id: 2, name: 'Toyota service' }], count: 1, error: null });
  await pending;
  assert.deepEqual(Array.from(h.states[0], s => s.id), [2]);
});

test('model searches require the matching brand-model pair and category before returning listings',async()=>{
 const h=harness();
 const pending=h.hook.fetchServices({...filters,selectedBrands:['Honda'],selectedModel:{brand:'Honda',slug:'fit'},selectedCategory:7,selectedDistrict:'გლდანი'},0,{all:true});
 const request=h.requests.find(r=>r.table==='mechanic_services');
 assert.ok(request.calls.some(([op,column,value])=>op==='contains'&&column==='vehicle_models'&&typeof value==='string'&&JSON.parse(value)[0].brand==='Honda'&&JSON.parse(value)[0].slug==='fit'));
 assert.ok(request.calls.some(([op,column,value])=>op==='eq'&&column==='category_id'&&value===7));
 assert.ok(request.calls.some(([op,column,value])=>op==='eq'&&column==='district'&&value==='გლდანი'));
 request.resolve({data:[],count:0,error:null}); await pending;
});

test('a failed page does not advance the cursor and a failed search is not an empty result', async () => {
  const h = harness();
  const request = async (page, response) => {
    const pending = h.hook.fetchServices(filters, page);
    h.requests.at(-1).resolve(response);
    await pending;
  };
  await request(0, { data: [{ id: 1, accepts_cash_payment: false }], count: 55 });
  assert.equal(h.states[0][0].accepts_cash_payment, false);
  await request(1, { error: { message: 'Offline' } });
  assert.equal(h.states[9], 0);
  assert.equal(h.states[7], true);
  assert.equal(h.states[0].length, 1);
  await request(1, { data: [{ id: 25 }], count: 55 });
  assert.equal(h.states[9], 1);
  await request(0, { error: { message: 'Offline' } });
  assert.equal(h.states[10], true);
  assert.equal(h.states[6], 0);
  assert.equal(h.states[7], false);
  await request(0, { data: [], count: 0 });
  assert.equal(h.states[10], false);
});

test('rotation avoids exact counts and advances past deactivated IDs on the last page', async () => {
  const h = harness();
  const pending = h.hook.fetchServices({ ...filters, sortBy: 'rotation' });
  h.requests[0].resolve({ data: [{ id: 1 }, { id: 2 }] });
  await tick();
  h.requests[1].resolve({ data: [{ id: 2 }] });
  await pending;
  for (const request of h.requests) assert.equal(request.calls.find(([method]) => method === 'select')[2].count, undefined);
  assert.equal(h.states[7], false);
});

test('service search distinguishes IDs, permalinks, formatted phones and free text', () => {
  const { serviceSearch } = searchUtils;
  for (const input of ['100', '#100', '№ 100', '/service/100-old-name', 'https://fixup.ge/en/service/100-test?q=test']) {
    assert.equal(serviceSearch(input).listingId, 100);
  }
  assert.equal(serviceSearch('/ru/service/legacy-slug').slug, 'legacy-slug');
  assert.equal(serviceSearch('+995 555-12-34-56').phone, '555123456');
  assert.equal(serviceSearch('  bMw    X5  ').text, 'bmw x5');
  assert.equal(serviceSearch('Ford Fusion').words[1].model, 'fusion');
  assert.equal(serviceSearch('კონდიციონერი').words[0].categories.includes(25), true);
});

test('multi-word predicates can match different fields including the provider', () => {
  const { serviceSearch, applyServiceSearch, searchRelation, searchPattern } = searchUtils;
  for (const text of ['დიაგნოსტიკა თბილისში', 'diagnostics Tbilisi', 'диагностика Тбилиси']) {
    const search = serviceSearch(text);
    assert.equal(search.words[1].location, 'თბილისი');
    assert.match(searchRelation(search), /search_mechanic_1:profiles/);
    const groups = [];
    const aliases = [];
    applyServiceSearch({ or(value, options) {
      if (options) aliases.push(options.referencedTable);
      else groups.push(value);
    } }, search);
    assert.deepEqual(aliases, ['search_mechanic', 'search_mechanic_1']);
    assert.equal(groups.length, 2);
    assert.match(groups[0], /category_id.in.\(17\)/);
    assert.match(groups[1], /city.eq."თბილისი"/);
  }
  assert.equal(JSON.parse(searchPattern('a,b"c%_')), '%a,b"c\\%\\_%');
});

test('relevance keeps paid tiers, prioritizes exact titles and retains rotation for ties', () => {
  const { rankSearch, serviceSearch } = searchUtils;
  const rows = [
    {id:1, category_id:17}, {id:2, category_id:17}, {id:3, name:'დიაგნოსტიკა'},
    {id:4, is_vip_active:true, vip_status:'vip'}, {id:5, is_vip_active:true, vip_status:'super_vip'},
    {id:6, is_vip_active:true, vip_status:'vip', vip_until:'2000-01-01'},
  ];
  assert.deepEqual(rankSearch([6,2,1,3,4,5], rows, serviceSearch('დიაგნოსტიკა')), [5,4,3,2,1,6]);
  assert.deepEqual(rankSearch([1,2], [{id:1,broad:'Ford'}, {id:2,broad:null}], serviceSearch('ბმვ')), [2,1]);
});

test('search embeds request only the public profile ID under column-level permissions', () => {
  const { serviceSearch, searchRelation } = searchUtils;
  for (const term of ['555123456', 'თბილისში დიაგნოსტიკა', 'Ford Fusion', 'BMW']) {
    const search = serviceSearch(term);
    const fields = searchRelation(search).split(',').filter(Boolean);
    assert.equal(fields.length, search.phone ? 1 : search.words.length);
    for (const field of fields) assert.match(field, /^search_mechanic(?:_\d+)?:profiles!fk_mechanic_services_profiles\(id\)$/);
  }
});
