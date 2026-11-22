'use strict';
/* Beta 1.0.8: authorized-data adapter. No unlicensed scraping in the browser.
   When a licensed JSON feed is available, configure window.ZANCLE_CORRENTI_API_URL
   in index.html before this script, pointing to your own HTTPS endpoint.
   Expected JSON: {source:'Piloti dello Stretto',date:'YYYY-MM-DD',
   updated_at:'ISO8601',interval_minutes:30,rows:[{time:'HH:MM',
   ganzirri:1.2,punta_pezzo:-0.5}, ...]}. */
(function(){
 const $=id=>document.getElementById(id);
 const zone=$('stretto-data-zone'),status=$('stretto-data-status');
 if(!zone||!status)return;
 let data=null;
 const fmt=n=>(n>0?'+':'')+n.toFixed(2);
 function validate(d){
  if(!d||d.source!=='Piloti dello Stretto'||!/^\d{4}-\d{2}-\d{2}$/.test(d.date||'')||d.interval_minutes!==30||!Array.isArray(d.rows))throw Error('Formato dati non valido');
  if(d.rows.length<2||d.rows.length>48)throw Error('Numero righe non valido');
  const unique=new Set();
  for(const row of d.rows){
   if(!/^([01]\d|2[0-3]):(00|30)$/.test(row.time||'')||unique.has(row.time))throw Error('Orari non validi');
   unique.add(row.time);
   if(!['ganzirri','punta_pezzo'].every(k=>typeof row[k]==='number'&&Number.isFinite(row[k])&&Math.abs(row[k])<=20))throw Error('Valori non validi');
  }
  if(d.date!==new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))throw Error('La fonte non riporta dati per oggi');
  return d;
 }
 function render(){
  if(!data)return;
  const key=zone.value,values=data.rows.map(r=>r[key]),lo=Math.min(-1,...values),hi=Math.max(1,...values),width=720,height=205;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Previsione della corrente di marea in nodi, segno positivo montante e negativo scendente');
  function add(tag,attrs,txt){const e=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));if(txt!==undefined)e.textContent=txt;svg.append(e)}
  const x=i=>45+i*(width-65)/(values.length-1),y=v=>15+(hi-v)*(height-50)/(hi-lo);
  add('line',{x1:45,y1:y(0),x2:width-20,y2:y(0),stroke:'#e3edf5','stroke-width':2});
  add('polyline',{points:values.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'#54c8f5','stroke-width':3});
  data.rows.forEach((r,i)=>{if(i%6===0)add('text',{x:x(i),y:height-13,fill:'#d4e6f5','font-size':12,'text-anchor':'middle'},r.time)});
  const table=document.createElement('table');table.style.cssText='width:100%;border-collapse:collapse;font-size:13px';
  const header=document.createElement('tr');['Ora','Corrente (nodi)','Tipo'].forEach(t=>{const c=document.createElement('th');c.textContent=t;c.style.padding='6px';header.append(c)});table.append(header);
  data.rows.forEach(r=>{const tr=document.createElement('tr'),v=r[key];[r.time,fmt(v),v>0?'Montante':v<0?'Scendente':'Stanca'].forEach(t=>{const td=document.createElement('td');td.textContent=t;td.style.cssText='padding:6px;border-top:1px solid #395975';tr.append(td)});table.append(tr)});
  $('stretto-data-chart').replaceChildren(svg);$('stretto-data-table').replaceChildren(table);
  status.textContent='Previsione del '+data.date+' · Fonte: '+data.source+' · Aggiornamento: '+(data.updated_at||'non specificato');
 }
 zone.addEventListener('change',render);
 const endpoint=window.ZANCLE_CORRENTI_API_URL;
 if(!endpoint){status.textContent='In attesa di una fonte JSON autorizzata. Apri la tabella originale dei Piloti dello Stretto qui sotto.';return;}
 try{const u=new URL(endpoint,location.href);if(u.protocol!=='https:')throw Error('Endpoint non HTTPS');
 fetch(u.href,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Servizio non disponibile');return r.json()}).then(d=>{data=validate(d);render()}).catch(e=>{status.textContent='Dati non disponibili: '+e.message+'. Consulta la fonte originale.'});
 }catch(e){status.textContent='Configurazione fonte non valida: '+e.message}
})();
