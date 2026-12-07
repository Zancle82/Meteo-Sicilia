"use strict";
(function(){
 let map=null,flow=null,tiles=null,activePlace='overview',activeDirection='none';
 const places=document.getElementById('stretto-places');
 const status=document.getElementById('stretto-map-status');
 const node=document.getElementById('stretto-map');
 const directions=[...document.querySelectorAll('[data-stretto-dir]')];
 const buttons=[...document.querySelectorAll('[data-stretto-place]')];
 const markers=new Map(),labels=[];
 const points=[
  ['messina','Messina',38.1938,15.5540],
  ['ganzirri','Ganzirri',38.2584,15.6149],
  ['capo-peloro','Capo Peloro',38.2679,15.6507],
  ['villa','Villa San Giovanni',38.2179,15.6365],
  ['punta-pezzo','Punta Pezzo',38.2313,15.6380],
  ['reggio','Reggio Calabria',38.1113,15.6474]
 ];
 const allPoints=points.map(([, ,lat,lon])=>[lat,lon]);
 const channel=[[38.181,15.604],[38.211,15.616]];
 const flowColors={montante:'#40d9ff',scendente:'#ff9a76'};

 function syncLabels(){
  labels.forEach(({id,label})=>{
   const visible=map.getZoom()>=12||['messina','capo-peloro','villa'].includes(id);
   if(visible&&!map.hasLayer(label))label.addTo(map);
   if(!visible&&map.hasLayer(label))map.removeLayer(label);
  });
 }
 function focusPlace(place){
  if(!map)return;
  const marker=markers.get(place);
  if(!marker&&place!=='overview')return;
  activePlace=place;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.strettoPlace===place)));
  if(marker){
   map.setView(marker.getLatLng(),14,{animate:false});
   marker.openPopup();
  }else{
   map.closePopup();
   map.fitBounds(allPoints,{padding:[22,24],maxZoom:12,animate:false});
  }
  syncLabels();
 }
 function drawFlow(){
  if(!map)return;
  if(flow){map.removeLayer(flow);flow=null;}
  const north=activeDirection==='montante';
  const fillColor=flowColors[activeDirection];
  if(!fillColor)return;
  // Project the same schematic endpoints so the head follows the shaft at any zoom.
  // This is a direction symbol, not a velocity vector or a model trajectory.
  const tail=map.project(channel[north?0:1]),tip=map.project(channel[north?1:0]);
  const dx=tip.x-tail.x,dy=tip.y-tail.y,length=Math.hypot(dx,dy);
  if(length<13)return;
  const ux=dx/length,uy=dy/length;
  const headLength=Math.min(23,length*.44);
  const halfHead=Math.min(12,headLength*.62),halfShaft=Math.min(4.5,halfHead*.44);
  function offset(distance,width){
   return map.unproject(L.point(tail.x+ux*distance-uy*width,tail.y+uy*distance+ux*width));
  }
  const neck=length-headLength;
  const contour=[[0,halfShaft],[neck,halfShaft],[neck,halfHead],[length,0],[neck,-halfHead],[neck,-halfShaft],[0,-halfShaft]];
  flow=L.polygon(contour.map(([d,w])=>offset(d,w)),{
   className:'stretto-flow-arrow',
   interactive:false,smoothFactor:0,color:'#10283b',weight:2.5,lineJoin:'round',fillColor,fillOpacity:1
  }).addTo(map);
 }
 function setDirection(dir){
  activeDirection=dir;
  directions.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.strettoDir===dir)));
  const note=document.getElementById('stretto-dir-note');
  if(note)note.textContent=dir==='none'?'Visualizzazione geografica, senza indicazioni di corrente.':dir==='montante'?'Schema generale: montante dallo Ionio verso il Tirreno. Non indica la corrente attuale.':'Schema generale: scendente dal Tirreno verso lo Ionio. Non indica la corrente attuale.';
  drawFlow();
 }
 function show(){
  if(!node||!places||!status)return;
  if(typeof L==='undefined'){
   status.textContent='Mappa interattiva non disponibile. Puoi comunque aprire le previsioni dal sito dei Piloti qui sotto.';
   node.hidden=true;
   directions.forEach(b=>b.disabled=true);
   return;
  }
  if(map){map.invalidateSize();return;}
  node.hidden=false;
  map=L.map(node,{scrollWheelZoom:false});
  tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'});
  let tileLoaded=false;
  tiles.on('tileload',()=>{
   tileLoaded=true;
   status.textContent='';
   status.hidden=true;
  });
  tiles.on('tileerror',()=>{
   if(!tileLoaded){
    status.hidden=false;
    status.textContent='Sfondo geografico non disponibile. Puoi ancora consultare le previsioni sul sito dei Piloti.';
   }
  });
  tiles.addTo(map);
  for(const [id,name,lat,lon] of points){
   const isStation=id==='ganzirri'||id==='punta-pezzo';
   const marker=L.circleMarker([lat,lon],{radius:isStation?7:5,color:'#fff',weight:2,fillColor:isStation?'#c16b12':'#1686c5',fillOpacity:1}).addTo(map).bindPopup(name);
   markers.set(id,marker);
   if(isStation)marker.on('click',()=>focusPlace(id));
   const label=L.marker([lat,lon],{interactive:false,keyboard:false,icon:L.divIcon({className:'',html:`<span class="stretto-place-label">${name}</span>`,iconSize:[0,0],iconAnchor:[-9,10]})});
   labels.push({id,label});
  }
  map.on('zoomend',()=>{syncLabels();drawFlow();});
  places.hidden=false;
  directions.forEach(b=>b.disabled=false);
  focusPlace(activePlace);
  setDirection(directions.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.strettoDir||'none');
 }
 buttons.forEach(b=>b.addEventListener('click',()=>focusPlace(b.dataset.strettoPlace)));
 directions.forEach(b=>b.addEventListener('click',()=>{
  show();
  if(!map)return;
  const dir=b.dataset.strettoDir;
  // Schematics span the channel, so make them visible even after zooming into a station.
  if(dir!=='none')focusPlace('overview');
  setDirection(dir);
 }));
 document.querySelector('[data-tab="mare"]')?.addEventListener('click',()=>requestAnimationFrame(show));
 if(!document.getElementById('panel-mare')?.hidden)requestAnimationFrame(show);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&map)requestAnimationFrame(()=>map.invalidateSize())});
})();
