'use strict';
/* Set window.ZANCLE_CORRENTI_API_URL to an authorized HTTPS JSON feed.
   date and HH:MM are civil time in Europe/Rome. Repeated local times are
   ambiguous in this format and are not accepted without an offset. */
(function(){
 const count=48,step=30;
 const stations=['ganzirri','punta_pezzo'];
 const timeFormat=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'});
 function localDate(now){
  const p=Object.fromEntries(timeFormat.formatToParts(now).map(({type,value})=>[type,value]));
  return p.year+'-'+p.month+'-'+p.day;
 }
 function label(i){
  return String(Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00');
 }
 function makeSlots(d,today=localDate(new Date())){
  if(!d||d.source!=='Piloti dello Stretto'||typeof d.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||d.interval_minutes!==step||!Array.isArray(d.rows))throw Error('Formato dati non valido');
  if(d.date!==today)throw Error('La fonte non riporta dati per oggi');
  if(!d.rows.length||d.rows.length>count)throw Error('Numero righe non valido');
  const slots=Array.from({length:count},(_,i)=>({time:label(i),minute:i*step,row:null}));
  for(const row of d.rows){
   if(!row||typeof row.time!=='string'||!/^([01]\d|2[0-3]):(00|30)$/.test(row.time))throw Error('Orari non validi');
   const i=Number(row.time.slice(0,2))*2+(row.time.endsWith(':30')?1:0);
   if(slots[i].row)throw Error('Orario ripetuto o ambiguo');
   if(!stations.every(k=>typeof row[k]==='number'&&Number.isFinite(row[k])&&Math.abs(row[k])<=20))throw Error('Valori non validi');
   slots[i].row=row;
  }
  return slots;
 }
 function series(slots,key){
  const segments=[];
  let segment=[];
  for(const {minute,row} of slots){
   if(row){segment.push({minute,value:row[key]});continue;}
   if(segment.length){segments.push(segment);segment=[];}
  }
  if(segment.length)segments.push(segment);
  return segments;
 }
 if(typeof module==='object'&&module.exports)module.exports={localDate,makeSlots,series};
 if(typeof document==='undefined')return;

 const $=id=>document.getElementById(id);
 const zone=$('stretto-data-zone'),status=$('stretto-data-status');
 const chart=$('stretto-data-chart'),tableRoot=$('stretto-data-table');
 if(!zone||!status||!chart||!tableRoot)return;
 let data=null,slots=[];
 const fmt=n=>(n>0?'+':'')+n.toFixed(2);
 function render(){
  if(!data)return;
  const key=zone.value;
  if(!stations.includes(key))return;
  const segments=series(slots,key);
  const values=segments.flat().map(p=>p.value);
  const lo=Math.min(-1,...values),hi=Math.max(1,...values),width=540,height=208;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Previsione della corrente di marea in nodi, ora locale. Le interruzioni indicano dati mancanti.');
  function add(tag,attrs,txt){
   const el=document.createElementNS(ns,tag);
   Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
   if(txt!==undefined)el.textContent=txt;
   svg.append(el);
  }
  const lastMinute=(count-1)*step, x=m=>49+m*(width-83)/lastMinute;
  const y=v=>19+(hi-v)*(height-62)/(hi-lo);
  const axis={stroke:'#a4b9cc','stroke-width':1};
  add('line',{x1:x(0),y1:y(hi),x2:x(0),y2:y(lo),...axis});
  add('line',{x1:x(0),y1:y(0),x2:x(lastMinute),y2:y(0),stroke:'#e3edf5','stroke-dasharray':'4 4'});
  const ticks={fill:'#e3edf5','font-size':15};
  for(const v of [hi,0,lo])add('text',{x:x(0)-7,y:y(v)+5,'text-anchor':'end',...ticks},String(v));
  for(const m of [0,360,720,1080,lastMinute])add('text',{x:x(m),y:height-10,'text-anchor':'middle',...ticks},label(m/step));
  for(const group of segments){
   if(group.length>1)add('polyline',{points:group.map(p=>x(p.minute)+','+y(p.value)).join(' '),fill:'none',stroke:'#54c8f5','stroke-width':3});
   else add('circle',{cx:x(group[0].minute),cy:y(group[0].value),r:3,fill:'#54c8f5'});
  }
  const table=document.createElement('table');
  table.style.cssText='width:100%;border-collapse:collapse;font-size:13px';
  const caption=table.createCaption();
  caption.textContent='Valori ogni 30 minuti (ora locale)';
  const header=table.createTHead().insertRow();
  for(const t of ['Ora','Corrente (nodi)','Tipo']){
   const cell=document.createElement('th');
   cell.scope='col';
   cell.textContent=t;
   cell.style.padding='6px';
   header.append(cell);
  }
  const body=table.createTBody();
  for(const {time,row} of slots){
   const tr=body.insertRow(),v=row?.[key];
   const cells=row?[time,fmt(v),v>0?'Montante':v<0?'Scendente':'Stanca']:[time,'—','Non disponibile'];
   for(const t of cells){
    const td=tr.insertCell();
    td.textContent=t;
    td.style.cssText='padding:6px;border-top:1px solid #395975';
   }
  }
  chart.replaceChildren(svg);
  tableRoot.replaceChildren(table);
  const missing=count-values.length;
  status.textContent='Previsione del '+data.date+' · Fonte: '+data.source+' · Aggiornamento: '+(data.updated_at||'non specificato')+
   (missing?' · Intervalli senza dati: '+missing+'.':'');
 }

 zone.addEventListener('change',render);
 const endpoint=window.ZANCLE_CORRENTI_API_URL;
 if(!endpoint){
  status.textContent='In attesa di una fonte JSON autorizzata. Apri la tabella originale dei Piloti dello Stretto qui sotto.';
  return;
 }
 try{
  const u=new URL(endpoint,location.href);
  if(u.protocol!=='https:')throw Error('Endpoint non HTTPS');
  fetch(u.href,{cache:'no-store'}).then(r=>{
   if(!r.ok)throw Error('Servizio non disponibile');
   return r.json();
  }).then(d=>{
   slots=makeSlots(d);
   data=d;
   render();
  }).catch(e=>{status.textContent='Dati non disponibili: '+e.message+'. Consulta la fonte originale.'});
 }catch(e){status.textContent='Configurazione fonte non valida: '+e.message}
})();
