import {presets,choices,series,location as coords,forecast,search,csv} from './ensemble.mjs';
const $=id=>document.getElementById(id),put=(id,text)=>{$(id).textContent=text};
const button=(title,click)=>Object.assign(document.createElement('button'),{type:'button',textContent:title,onclick:click});
const variable=$('variable'),slider=$('hour'),limit=$('limit'),svg=$('fan');
let request,data,selected,rows=[],width=0,local,day;
const fmt=n=>Number.isFinite(n)?String(+n.toFixed(2)):'—';
const closest=()=>rows.reduce((a,r,i)=>Math.abs(r.t-Date.now()/1000)<Math.abs(rows[a].t-Date.now()/1000)?i:a,0);
const clock=r=>local.format(r.t*1000);
function select(i){
 slider.value=i;
 const r=rows[+slider.value],v=choices[variable.value],n=r.values.length;
 const rule=v.prefix.toLowerCase()+' '+fmt(limit.valueAsNumber)+' '+v.unit;
 put('date',clock(r)); put('median',n?fmt(r.mid)+' '+v.unit:'Unavailable');
 put('band',n?fmt(r.low)+' to '+fmt(r.high)+' '+v.unit:'—');
 put('ratio',n?r.hits+' of '+n:'—');put('label',v.prefix+' '+fmt(limit.valueAsNumber)+' '+v.unit);
 put('reading',n?r.hits+' of '+n+' forecasts '+(r.hits===1?'is':'are')+' '+rule+'.':'No forecasts for this hour.');
 slider.setAttribute('aria-valuetext',clock(r)+' · '+$('reading').textContent);
 draw();
}
function draw(){
 if(!rows.length||$('desk').hidden)return;
 const W=width=svg.clientWidth,H=svg.clientHeight;
 const vals=rows.filter(d=>d.values.length);
 const min=Math.floor(Math.min(...vals.map(d=>d.low)));
 const max=Math.max(min+1,Math.ceil(Math.max(...vals.map(d=>d.high))));
 const x=i=>39+(W-50)*i/(rows.length-1), y=v=>16+(H-48)*(max-v)/(max-min);
 const el=(tag,attrs,text)=>{
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  if(text!==undefined)n.textContent=text;svg.append(n);
 };
 svg.setAttribute('viewBox',[0,0,W,H].join(' '));
 svg.replaceChildren();
 for(let j=0;j<=4;j++){
  const v=min+(max-min)*j/4;
  el('line',{x1:39,x2:W-11,y1:y(v),y2:y(v),stroke:'#ccdae8'});
  el('text',{x:34,y:y(v)+4,'text-anchor':'end'},fmt(v));
 }
 let last='',prev=-100;
 rows.forEach((r,i)=>{
  const t=day.format(r.t*1000);
  if(t!==last&&x(i)>prev+43&&x(i)<W-19){
   el('text',{x:x(i),y:H-8,'text-anchor':'middle'},t);
   el('line',{x1:x(i),x2:x(i),y1:16,y2:H-32,stroke:'#dce6f2'});
   prev=x(i);
  }
  last=t;
 });
 const pts=(items,k)=>items.map(i=>x(i)+','+y(rows[i][k])).join(' ');
 let run=[];
 for(let i=0;i<=rows.length;i++){
  if(rows[i]?.values.length){run.push(i);continue}
  if(!run.length)continue;
  el('polygon',{points:pts(run,'high')+' '+pts([...run].reverse(),'low'),fill:'#8ecbf4','fill-opacity':0.85});
  el('polyline',{points:pts(run,'mid'),fill:'none',stroke:'#10345e','stroke-width':2.2});
  run=[];
 }
 const t=limit.valueAsNumber;
 if(t>=min&&t<=max)el('line',{x1:39,x2:W-11,y1:y(t),y2:y(t),stroke:'#b84d00','stroke-width':2,'stroke-dasharray':'5 4'});
 const i=+slider.value;
 el('line',{x1:x(i),x2:x(i),y1:12,y2:H-29,stroke:'#611489','stroke-width':2});
 if(rows[i].values.length)el('circle',{cx:x(i),cy:y(rows[i].mid),r:4,fill:'#611489'});
 svg.setAttribute('aria-label',choices[variable.value].label+', median and middle 80 percent. '+clock(rows[i])+'. '+$('reading').textContent);
}
function refresh(init=false){
 if(!data)return;
 if(!limit.validity.valid||!Number.isFinite(limit.valueAsNumber)){
  limit.setAttribute('aria-invalid','true');
  $('desk').classList.add('invalid');return;
 }
 $('desk').classList.remove('invalid');limit.removeAttribute('aria-invalid');
 const list=series(data,variable.value,limit.valueAsNumber);
 if(!list.some(r=>r.values.length)||list.at(-1).t*1000<Date.now())throw Error('Missing forecasts');
 rows=list; slider.max=rows.length-1;
 $('rows').replaceChildren(...rows.map(r=>{
  const tr=document.createElement('tr');
  for(const s of [clock(r),fmt(r.low),fmt(r.mid),fmt(r.high),r.values.length?r.hits+' / '+r.values.length:'—']){
   const cell=document.createElement('td');cell.textContent=s;tr.append(cell);
  }
  return tr;
 }));
 select(init?closest():slider.value);
}
function start(){
 request?.abort(); request=new AbortController();
 $('options').replaceChildren();$('desk').hidden=true;data=null;rows=[];
 return request;
}
async function get(url,c){
 const f=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([c.signal,AbortSignal.timeout(18000)])});
 if(!f.ok)throw Error();
 return f.json();
}
async function load(name,lat,lon){
 const c=start();put('hint','Requesting forecasts for '+name+'…');
 try{
  const j=await get(forecast(lat,lon),c);if(c.signal.aborted)return;
  const timeZone=j.timezone;
  local=new Intl.DateTimeFormat('en-CA',{timeZone,weekday:'short',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
  day=new Intl.DateTimeFormat('en-CA',{timeZone,weekday:'short'});
  for(const key in choices)if(!series(j,key,0).some(r=>r.values.length))throw Error();
  selected=[name,lat,lon];data=j;
  put('hint','');put('name',name);put('time',timeZone+' · Model grid '+fmt(j.latitude)+', '+fmt(j.longitude)+' · Retrieved '+new Date().toISOString().slice(0,16).replace('T',' ')+' UTC');
  if(!limit.validity.valid)limit.value=choices[variable.value].limit;
  $('desk').hidden=false;refresh(true);$('name').focus({preventScroll:true});$('desk').scrollIntoView();
 }catch{
  if(c.signal.aborted)return;
  data=null;$('desk').hidden=true;put('hint','Could not load a full forecast. Check the location or retry later.');
 }
}
$('find').onsubmit=async e=>{
 e.preventDefault();
 const name=$('query').value.trim(),c=start();
 if(/^[-+.\d\s]+,[-+.\d\s]+$/.test(name)){
  try{const [lat,lon]=coords(...name.split(','));return load(lat+', '+lon,lat,lon)}catch{return put('hint','Latitude must be between −90 and 90, longitude between −180 and 180.')}
 }
 if(name.length<2)return put('hint','Enter at least two letters.');
 put('hint','Finding places…');
 try{
  const j=await get(search(name),c); if(c.signal.aborted)return;
  const places=(j.results||[]).filter(p=>p.name&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
  put('hint',places.length?'Choose a place for the forecast.':'No matches. Try a nearby town or coordinates.');
  for(const p of places){
   const label=[p.name,p.admin2,p.admin1,p.country].filter(Boolean).join(', ');
   $('options').append(button(label,()=>load(label,p.latitude,p.longitude)));
  }
 }catch{if(!c.signal.aborted)put('hint','Place search is unavailable. Try coordinates or a quick pick.')}
};
for(const p of presets)$('presets').append(button(p[0],()=>load(...p)));
variable.onchange=()=>{
 const v=choices[variable.value];limit.value=v.limit;limit.step=v.step;
 if(variable.value==='precipitation')limit.min=0;else limit.removeAttribute('min');
 put('condition',v.prefix+' ('+v.unit+')');refresh();
};
limit.oninput=()=>refresh();slider.oninput=()=>select(slider.value);
$('again').onclick=()=>load(...selected);
$('now').onclick=()=>select(closest());
function best(score){
 const eligible=rows.map((r,i)=>r.values.length&&r.t*1000>=Date.now()?{i,v:score(r)}:null).filter(Boolean);
 if(eligible.length)select(eligible.reduce((a,b)=>a.v>=b.v?a:b).i);
}
$('wide').onclick=()=>best(r=>r.high-r.low);
$('split').onclick=()=>best(r=>-Math.abs(r.hits/r.values.length-.5));
function move(e){if(width>50)select(Math.round((e.clientX-svg.getBoundingClientRect().left-39)*(rows.length-1)/(width-50)))}
svg.onpointerdown=move;svg.onpointermove=e=>{if(e.buttons===1)move(e)};
new ResizeObserver(draw).observe(svg);
$('save').onclick=()=>{
 const href=URL.createObjectURL(new Blob([csv(rows,variable.value,limit.valueAsNumber)],{type:'text/csv;charset=utf-8'}));
 Object.assign(document.createElement('a'),{href,download:'gem-'+selected[1]+'-'+selected[2]+'-'+variable.value+'.csv'}).click();
 setTimeout(()=>URL.revokeObjectURL(href),2000);
};
