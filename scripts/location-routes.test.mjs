import assert from 'node:assert/strict';
import test from 'node:test';
import {locationRoutes} from './location-routes.mjs';

test('city and category-city URLs use separate namespaces and 1-service/1-provider eligibility',()=>{
 const categories=[{id:11,name:'ძრავის შეკეთება'},{id:17,name:'დიაგნოსტიკა'}];
 const rows=[
  ...Array.from({length:2},(_,i)=>({city:'რუსთავი',category_id:11,mechanic_id:'m'+i})),
  {city:'ბათუმი',category_id:11,mechanic_id:'one'},
  {city:'გორი',category_id:11,mechanic_id:'',is_active:true},
  {city:'ქუთაისი',category_id:11,mechanic_id:'m3',is_active:false},
 ];
 const routes=locationRoutes(rows,categories);
 assert.ok(routes.indexable.includes('/city/rustavi'));
 assert.ok(routes.indexable.includes('/city/batumi'));
 assert.ok(routes.indexable.includes('/category/dzravis-sheketeba/city/rustavi'));
 assert.ok(routes.indexable.includes('/category/dzravis-sheketeba/city/batumi'));
 // Missing provider ID stays rendered as developing page but not indexable
 assert.ok(routes.render.includes('/city/gori'));
 assert.ok(!routes.indexable.includes('/city/gori'));
 // Inactive-only or zero-inventory cities are excluded
 assert.ok(!routes.render.includes('/city/kutaisi'));
 assert.ok(!routes.render.includes('/city/tbilisi'));
 // Never collide with district namespace
 assert.ok(!routes.render.includes('/category/dzravis-sheketeba/rustavi'));
 assert.equal(new Set(routes.render).size,routes.render.length);
});

test('a category-city page qualifies only with its own inventory, independently of its city',()=>{
 const services=[{city:'თბილისი',category_id:11,mechanic_id:'m1'}];
 const paths=locationRoutes(services,[{id:11,name:'ძრავის შეკეთება'},{id:17,name:'დიაგნოსტიკა'}]);
 assert.ok(paths.indexable.includes('/city/tbilisi'));
 assert.ok(paths.indexable.includes('/category/dzravis-sheketeba/city/tbilisi'));
 assert.ok(!paths.render.some(path=>path.includes('diagnostika')));
});
