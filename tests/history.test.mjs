import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monthRange,previousMonth,searchBox,nearbyStations,airportLinks} from '../web/history.mjs';

test('calendar months include leap day and cross the year boundary',()=>{
 assert.deepEqual(monthRange('2024-02'),{from:'2024-02-01',through:'2024-02-29'});
 assert.equal(previousMonth(new Date('2026-01-01T00:00:00Z')),'2025-12');
 assert.equal(monthRange('2024-13'),null);
});

test('daily station links respect radius, partial date overlap and alphanumeric IDs',()=>{
 const point={lat:64,lon:-120};
 const station=(id,x,start,end)=>({geometry:{coordinates:[x,64]},properties:{
  CLIMATE_IDENTIFIER:id,DLY_FIRST_DATE:start,DLY_LAST_DATE:end
 }});
 const rows=nearbyStations([
  station('502S001',-119.2,'2024-02-29 00:00:00','2024-03-12'),
  station('1234567',-120,'2023-01-01','2024-02-01'),
  station('1234568',-120,'2023-01-01','2024-01-31'),
  station('1234569',-118,'2023-01-01','2024-02-15'),
  station('1234570',-120,null,null),{}
 ],point,monthRange('2024-02'),50);
 assert.deepEqual(rows.map(r=>r.id),['1234567','502S001']);
 assert.equal(rows[1].url,'https://coolcode.ca/weatherarchive/?a=502S001&from=2024-02-01&through=2024-02-29');
 assert.ok(+searchBox(point,50).split(',')[2]>-119.2);
});

test('a newly configured airport can win the distance comparison without an aviation match',()=>{
 const place={lat:47,lon:-60};
 const airports=[{lat:44,lon:-63,slug:'halifax',icao:'CYHZ'}];
 assert.match(airportLinks(airports,place).flight,/airport=CYHZ/);
 airports.push({...place,slug:'additional'});
 const a=airportLinks(airports,place);
 assert.match(a.receipt,/station=additional/);
 assert.equal(a.flight,null);
 assert.equal(a.distance,0);
});
