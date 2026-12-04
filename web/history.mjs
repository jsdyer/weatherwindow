import {distance,nearest} from './model.mjs';

export function monthRange(value) {
  if (!/^\d{4}-(0[1-9]|1[012])$/.test(value)) return null;
  const from = value + '-01';
  const last = new Date(from + 'T00:00:00Z');
  last.setUTCMonth(last.getUTCMonth()+1,0);
  return {from, through:last.toISOString().slice(0,10)};
}

export function previousMonth(now) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).toISOString().slice(0,7);
}

export function searchBox({lat,lon},km) {
  const y = km/110, x = y / Math.cos((Math.abs(lat)+y)*Math.PI/180);
  return [Math.max(-180,lon-x),lat-y,Math.min(180,lon+x),lat+y].join(',');
}

export function archiveLink(id,{from,through}) {
  return 'https://coolcode.ca/weatherarchive/?'+new URLSearchParams({a:id,from,through});
}

export function nearbyStations(features,place,range,radius) {
  const result=[];
  for (const feature of features) {
    const p=feature.properties, point=feature.geometry?.coordinates;
    if (!p || !Array.isArray(point) || !point.slice(0,2).every(Number.isFinite)) continue;
    const id=String(p.CLIMATE_IDENTIFIER||''), first=String(p.DLY_FIRST_DATE||'').slice(0,10),
          last=String(p.DLY_LAST_DATE||'').slice(0,10);
    if (!/^[A-Z0-9]{7}$/.test(id) || ![first,last].every(v=>/^\d{4}-\d{2}-\d{2}$/.test(v))
        || first>range.through || last<range.from) continue;
    const km=distance(place,{lon:point[0],lat:point[1]});
    if (km<=radius) result.push({id,name:p.STATION_NAME||id,first,last,km,url:archiveLink(id,range)});
  }
  return result.sort((a,b)=>a.km-b.km);
}

export function airportLinks(airports,place) {
  const a=nearest(airports,place);
  if (!a) return null;
  const root='https://coolcode.ca/';
  return {...a, receipt:root+'forecastreceipt/?'+new URLSearchParams({station:a.slug,provider:'noaa-gfs',group:'lead'})+'#accuracy',
    flight:a.icao ? root+'flightweather/?airport='+encodeURIComponent(a.icao)+'#workspace' : null};
}
