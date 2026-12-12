// All thresholds use the measurement units supplied by Open-Meteo.
export const presets = [
 ['Langley, BC',49.10107,-122.65883],['Halifax, NS',44.65,-63.57],
 ['Glasgow, Scotland',55.865,-4.25763],['Edinburgh, Scotland',55.95,-3.19],
 ['Nairobi, Kenya',-1.28,36.82],['São Paulo, Brazil',-23.55,-46.63]
];
export const choices={
 temperature_2m:{unit:'°C',label:'Air temperature',prefix:'At or below',limit:0,step:0.1},
 precipitation:{unit:'mm',label:'Precipitation in the preceding hour',prefix:'At least',limit:0.1,step:0.01}
};
export function location(lat,lon){
 if([lat,lon].some(v=>v===null||String(v).trim()===''||!Number.isFinite(+v))||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Pick valid latitude and longitude.');
 return [Number(lat),Number(lon)];
}
export function forecast(lat,lon){
 const [latitude,longitude]=location(lat,lon);
 return 'https://ensemble-api.open-meteo.com/v1/ensemble?'+new URLSearchParams({latitude,longitude,
  hourly:Object.keys(choices).join(','),models:'gem_global',forecast_days:7,timezone:'auto',timeformat:'unixtime'});
}
export function search(name){
 return 'https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:name.trim(),count:30,language:'en',format:'json'});
}
function quantile(sorted,p){
 const k=p*(sorted.length-1),i=Math.floor(k),f=k-i;
 return sorted[i]*(1-f)+sorted[Math.ceil(k)]*f;
}
export function series(data,key,limit){
 const {hourly:h,hourly_units:units}=data;
 if(!choices[key]||!Number.isFinite(limit)||!Array.isArray(h?.time)||!h.time.length||units?.time!=='unixtime'||units[key]!==choices[key].unit)throw Error('Unsupported weather response');
 const keys=Object.keys(h).filter(k=>k===key||k.startsWith(key+'_member')&&/^\d+$/.test(k.slice(key.length+7)));
 if(keys.length<2||keys.some(k=>!Array.isArray(h[k])||h[k].length!==h.time.length||units[k]!==units[key]))throw Error('No ensemble');
 return h.time.map((t,i)=>{
  if(!Number.isInteger(t)||i&&h.time[i-1]+3600!==t)throw Error('Invalid hours');
  const values=keys.map(k=>h[k][i]).filter(Number.isFinite).sort((a,b)=>a-b);
  if(!values.length)return {t,values};
  return {t,values,low:quantile(values,0.1),mid:quantile(values,0.5),high:quantile(values,0.9),
   hits:values.filter(v=>key==='temperature_2m'?v<=limit:v>=limit).length};
 });
}
export function csv(rows,key,limit){
 const label=choices[key];
 return ['hour_utc,variable,units,p10,median,p90,comparison,threshold,matches,available_members,source',
 ...rows.map(r=>[new Date(r.t*1000).toISOString(),key,label.unit,...[r.low,r.mid,r.high].map(v=>v?.toFixed(3)),label.prefix,limit,r.hits,r.values.length,'ECCC GEM via Open-Meteo'].join(','))].join('\r\n');
}
