import {test} from 'node:test';
import assert from 'node:assert/strict';
import {series,forecast,search,csv} from '../web/outlook/ensemble.mjs';
function fixture(){
 const h={time:[0,3600,7200],temperature_2m:[0,2,null],temperature_2m_member01:[-2,null,null],temperature_2m_member02:[2,8,null]};
 return {hourly:h,hourly_units:{...Object.fromEntries(Object.keys(h).map(k=>[k,'°C'])),time:'unixtime'}};
}
test('control included once, threshold inclusive, incomplete hours keep valid runs',()=>{
 const rows=series(fixture(),'temperature_2m',0);
 assert.equal(rows[0].hits,2);assert.equal(rows[0].mid,0);assert.equal(rows[0].low,-1.6);
 assert.equal(rows[1].mid,5);assert.equal(rows[2].mid,undefined);
 assert.match(csv(rows,'temperature_2m',0),/At or below,0,2,3/);
});
test('preceding-hour precipitation includes zero when the threshold is zero',()=>{
 const w=JSON.parse(JSON.stringify(fixture()).replaceAll('temperature_2m','precipitation').replaceAll('°C','mm'));
 w.hourly.precipitation_member01[0]=0.1;
 assert.equal(series(w,'precipitation',0.1)[0].hits,2);
 assert.equal(series(w,'precipitation',0)[0].hits,3);
});
test('a changed time step or unit fails explicitly',()=>{
 const w=fixture();w.hourly.time[2]=7800;
 assert.throws(()=>series(w,'temperature_2m',0));
 assert.throws(()=>series(fixture(),'precipitation',2));
});
test('other locations and query characters',()=>{
 assert.match(forecast(-10.1,153.2),/latitude=-10.1&longitude=153.2/);
 assert.throws(()=>forecast('',25));assert.throws(()=>forecast(24,181));
 assert.equal(new URL(search('Saint John & area')).searchParams.get('name'),'Saint John & area');
});
