'use client';

// S.O.S. admin live map: SUPERHEROS at their last GPS point and customer
// requests at their pickup point. Redraws whenever the live data refreshes.

import {useEffect,useRef} from 'react';
import 'leaflet/dist/leaflet.css';
import m from './Marketplace.module.css';

const ATL=[33.749,-84.388];
const OPEN=['requested','matching','assigned','en_route','on_site','working'];
const fresh=v=>v&&Date.now()-new Date(v).getTime()<15*60*1000;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ago=v=>{if(!v)return 'never';const s=Math.round((Date.now()-new Date(v).getTime())/60000);return s<1?'just now':s<60?`${s} min ago`:s<1440?`${Math.round(s/60)} hr ago`:`${Math.round(s/1440)} days ago`};

export const COLORS={patrol:'#ff3b42',standby:'#fbbf24',off:'#6b7a90',waiting:'#38bdf8',active:'#34d399'};

export default function LiveMap({heroes=[],missions=[]}){
 const box=useRef(null),map=useRef(null),layer=useRef(null),L=useRef(null),fitted=useRef(false);

 useEffect(()=>{let gone=false;
  import('leaflet').then(mod=>{
   if(gone||!box.current||map.current)return;
   L.current=mod.default||mod;
   map.current=L.current.map(box.current,{zoomControl:true,attributionControl:true}).setView(ATL,10);
   L.current.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,className:'sos-dark-tiles',
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(map.current);
   layer.current=L.current.layerGroup().addTo(map.current);
   draw();
  });
  return()=>{gone=true;if(map.current){map.current.remove();map.current=null}};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 useEffect(()=>{draw()});

 function draw(){
  const Lf=L.current;if(!Lf||!layer.current)return;
  layer.current.clearLayers();const pts=[];
  heroes.filter(h=>h.lat!=null&&h.lng!=null).forEach(h=>{
   const live=h.on_duty&&fresh(h.last_gps_at),color=live?COLORS.patrol:h.ready?COLORS.standby:COLORS.off;
   Lf.circleMarker([h.lat,h.lng],{radius:live?9:6,color:'#fff',weight:live?2:1,fillColor:color,fillOpacity:live?.95:.6})
    .bindPopup(`<b>SUPERHERO · ${esc(h.name)}</b><br>${live?'On patrol':h.ready?'Off patrol':'Not cleared'} · GPS ${esc(ago(h.last_gps_at))}${h.phone?`<br>${esc(h.phone)}`:''}`)
    .addTo(layer.current);pts.push([h.lat,h.lng]);
  });
  missions.filter(x=>x.lat!=null&&x.lng!=null&&OPEN.includes(x.status)).forEach(x=>{
   const waiting=['requested','matching'].includes(x.status);
   Lf.circleMarker([x.lat,x.lng],{radius:10,color:'#fff',weight:2,fillColor:waiting?COLORS.waiting:COLORS.active,fillOpacity:.95})
    .bindPopup(`<b>CIVILLIAN · ${esc(x.customer||'Customer')}</b><br>${esc(x.service)} · ${esc(String(x.status).replaceAll('_',' '))}<br>${esc(x.address||'')}<br>Hero: ${esc(x.hero||'not assigned yet')}`)
    .addTo(layer.current);pts.push([x.lat,x.lng]);
  });
  if(!fitted.current&&pts.length){fitted.current=true;map.current.fitBounds(pts,{padding:[30,30],maxZoom:12})}
 }

 return <div className={m.mapWrap}>
  <div ref={box} className={m.map} role="img" aria-label="Live map of SUPERHEROS and customer requests"/>
  <div className={m.legend}>
   <span><i style={{background:COLORS.patrol}}/>SUPERHERO on patrol</span>
   <span><i style={{background:COLORS.standby}}/>SUPERHERO off patrol</span>
   <span><i style={{background:COLORS.off}}/>Not cleared</span>
   <span><i style={{background:COLORS.waiting}}/>Request waiting</span>
   <span><i style={{background:COLORS.active}}/>Request with a Hero</span>
  </div>
 </div>;
}
