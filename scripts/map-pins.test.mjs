import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { contents: `
    export * from "./src/components/map/pinGroups";
    export * from "./src/hooks/useMapServices";
  `, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'esm', platform: 'node',
  plugins: [{name:'local-only',setup(api) {
    api.onResolve({filter:/^(@tanstack\/react-query|@\/hooks\/useServices|@\/integrations\/supabase\/client)$/},
      ({path})=>({path,namespace:'stub'}));
    api.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export const useQuery = null, supabase = null, serviceCards = null;'}));
  }}],
});
const { groupPins, filterMapServices } = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('groups preserve every location, split on zoom, and keep co-located pins accessible', () => {
  const pins = [[0,0],[0,0],[0,20],[0,90]].map((position,key)=>({position,key}));
  const project = scale => ([lat,lng]) => ({x:lng*scale,y:lat*scale});
  const wide = groupPins(pins,project(1),11);
  assert.deepEqual(wide.map(g=>g.items.length),[3,1]);
  const zoomed = groupPins(pins,project(10),16);
  assert.deepEqual(zoomed.map(g=>g.items.length),[2,1,1]);
  assert.deepEqual(zoomed.flatMap(g=>g.items),pins);
  assert.deepEqual(groupPins([],project(1),11),[]);
});

const rows = [
  {id:3,name:'ძრავის შეკეთება',city:'ბათუმი',district:null,category:{id:1,name:'ძრავის შეკეთება'},mechanic:{id:'a',phone:'+995 500 00 00 01'}},
  {id:4,name:'სახელოსნო',city:'თბილისი',district:'გლდანი',category:{id:2,name:'დიაგნოსტიკა'},mechanic:{id:'b',first_name:'Test',last_name:'Example'}},
];
const select = (term,city=null,cat='all') => filterMapServices(rows,city,cat,term,'en',{3:{name_en:'Engine repair'}}).map(row=>row.id);

test('map search handles translated names, districts, phones and listing links without extra API reads', () => {
  for (const term of ['Engine repair','500000001','№3','#3','https://fixup.ge/service/3-test']) assert.deepEqual(select(term),[3],term);
  for (const term of ['გლდანი','Gldani','Test Example','დიაგნოსტიკა']) assert.deepEqual(select(term),[4],term);
  assert.deepEqual(select('','თბილისი',2),[4]);
  assert.deepEqual(select('','ბათუმი',2),[]);
  assert.deepEqual(select('Example','ბათუმი'),[]);
});
