import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
const code = await build({entryPoints:['src/lib/fuelComparison.ts'],bundle:true,format:'esm',write:false,platform:'node'});
const {fuelOffers, networkMinimums, fuelTotal, fuelTimestamp} =
  await import('data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].text).toString('base64'));
const data = [
  {name:'A',fuelPrices:[
    {fuelType:'Regular',price:4.3,selfServicePrice:4},
    {fuelType:'Regular extra',price:4.1,selfServicePrice:4.05},
    {fuelType:'Premium Diesel',price:3},
  ]},
  {name:'B',fuelPrices:[{fuelType:'Regular',price:4.1},{fuelType:'Premium',price:0},{fuelType:'CNG',price:1.6}]},
  {name:'C',fuelPrices:[{fuelType:'Regular',price:4.5,selfServicePrice:0},{fuelType:'LPG',price:NaN}]},
];
test('each network contributes its lowest quote per grade, preserving equal prices',()=>{
  const rates=fuelOffers(data,false);
  assert.deepEqual(networkMinimums(rates,'regular').map(o=>[o.name,o.price]),[['A',4.1],['B',4.1],['C',4.5]]);
  assert.equal(networkMinimums(rates,'diesel')[0].price,3);
  assert.equal(networkMinimums(rates,'premium').length,0);
  assert.equal(networkMinimums(rates,'cng')[0].price,1.6);
  assert.equal(networkMinimums(rates,'lpg').length,0);
});
test('only available self-service quotes compete, without standard rate fallback',()=>{
  const rates=fuelOffers(data,true);
  assert.equal(rates.length,2);
  const [winner]=networkMinimums(rates,'regular');
  assert.equal(winner.product.fuelType,'Regular');
  assert.equal(fuelTotal('40',winner.price,false),'160.00');
  assert.equal(fuelTotal('50',winner.price,true),'12.50');
});
test('calculator supports decimals and rejects invalid or non-positive values',()=>{
  assert.equal(fuelTotal('2,5',3.5,false),'8.75');
  for(const input of ['', '-1','0','bad','Infinity']) assert.equal(fuelTotal(input,4,false),null);
  assert.equal(fuelTotal('1',0,true),null);
});
test('timestamp uses Tbilisi time, including day rollover',()=>{
  assert.equal(fuelTimestamp('2026-11-30T21:15:00Z'),'01.12.2026, 01:15');
});
