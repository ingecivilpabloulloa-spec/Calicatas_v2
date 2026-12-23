// GEOC — Mapa de calicatas: ajustar posiciones sobre imagen satelital y exportar KMZ.
// Usa Leaflet (leaflet.js, incluido en el repositorio) y funciones de index.html y geoc_comun.js.
// Al mover una calicata se guarda la posición nueva y se conserva la original en cal.origen.

// Clave de ArcGIS Location Platform para la imagen satelital. Es pública (va en el código): solo sirve para mapas base
// y solo desde este sitio. Vence el 23-12-2027. Vacía = mapa de calles.
const CLAVE_MAPA='AAPTa7tgwsOKAunoTMhCv5Y-81g..BA6W__5MrSYBrWH6ji6eyiF8B3LKdFPSxQwHEN0RVgTpdUBRKgMrv8SkiBMWmfX9hGM7KCQhQ2eNP9KKtsdATBJOimwDXdHn0wuOVDaA1vO1wTuMn4SrbRBw3OqkYFZB6BhKoTUlxKZDxGYwGTnOHp2spj3PtFEE1cqahbkfsuGPb5O2slHP0JhU0D8glafXojYfSW4OUkpl8S1Yuz3Wa7TM_hKlhhPPofJQAywP5nR9FwY2TrRktiScdODPYOI.AT1_yTrzHheb';
const SATELITE={
  url:`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${CLAVE_MAPA}`,
  op:{maxNativeZoom:18,maxZoom:21,attribution:'Powered by <a href="https://www.esri.com">Esri</a> | Esri, Maxar, Earthstar Geographics, and the GIS User Community'}
},CALLES={
  url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  op:{maxNativeZoom:19,maxZoom:21,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}
};
let fondo=null;
// Pone el fondo del mapa. Si hay señal y no llega ninguna imagen satelital, pasa solo al mapa de calles.
function ponerFondo(sat){
  if(fondo)fondo.remove();
  const f=sat?SATELITE:CALLES; let bien=0,mal=0,avisado=false;
  elP('m-fondo').style.display=sat?'none':'';
  fondo=L.tileLayer(f.url,{...f.op,referrerPolicy:'strict-origin-when-cross-origin'})
    .on('tileload',()=>{bien++;avisado=false;})
    .on('tileerror',function(){
      mal++;
      if(sat&&!bien&&navigator.onLine){
        const cap=this; if(mal===3)setTimeout(()=>{if(fondo===cap&&!bien)ponerFondo(false);},0);
        return;
      }
      if(!avisado){avisado=true;toast('No se pudo cargar parte del fondo del mapa. Revisa la señal.','warn');}
    }).addTo(mapa);
}
let mapa=null,pines=null,selM=null;
const calsM=()=>proys[curP].cals||[];
const tieneXY=c=>c.lat!==''&&c.lng!==''&&!isNaN(num(c.lat))&&!isNaN(num(c.lng));
const COORD=['lat','lng','acc','utme','utmn','zona'];

function abrirMapa(){
  if(!calsM().length){toast('Este proyecto no tiene calicatas','err');return;}
  goTo('smp');
  if(!mapa){
    mapa=L.map('mapa',{zoomControl:false}).setView([-38.74,-72.6],6);
    L.control.zoom({position:'topright'}).addTo(mapa); L.control.scale({imperial:false}).addTo(mapa);
    ponerFondo(!!CLAVE_MAPA);
    pines=L.layerGroup().addTo(mapa);
    new ResizeObserver(()=>mapa.invalidateSize({animate:false})).observe(elP('mapa'));   // el centro debe coincidir con la cruz
  }
  const con=calsM().filter(tieneXY); selM=null;
  verMapa(); mapa.invalidateSize({animate:false});   // primero los botones: cambian el alto del mapa
  if(con.length)mapa.fitBounds(con.map(c=>[num(c.lat),num(c.lng)]),{padding:[50,50],maxZoom:18,animate:false});
}
function verMapa(){
  pines.clearLayers();
  const ch=elP('m-cals'); ch.innerHTML='';
  calsM().map((c,i)=>({c,i})).sort((a,b)=>String(a.c.id).localeCompare(String(b.c.id),undefined,{numeric:true})).forEach(({c,i})=>{
    const b=document.createElement('button');b.type='button';b.textContent=c.id;
    const s=document.createElement('small');s.textContent=!tieneXY(c)?'sin ubicar':c.origen?'ajustada':'original';b.appendChild(s);
    b.classList.toggle('act',i===selM);b.classList.toggle('mal',!tieneXY(c));
    b.onclick=()=>{selM=i;if(tieneXY(c))mapa.setView([num(c.lat),num(c.lng)],Math.max(mapa.getZoom(),18),{animate:false});verMapa();};
    ch.appendChild(b);
    if(!tieneXY(c))return;
    const m=L.marker([num(c.lat),num(c.lng)],{draggable:i===selM,zIndexOffset:i===selM?1000:0,title:c.id,
      icon:L.divIcon({className:'pin'+(i===selM?' sel':''),html:`<span>${esc(c.id)}</span><i></i>`,iconSize:[48,48],iconAnchor:[24,48]})}).addTo(pines);
    m.on('click',()=>{selM=i;verMapa();});
    m.on('dragend',()=>moverCal(i,m.getLatLng()));
  });
  const c=calsM()[selM];
  elP('m-info').textContent=!c?'Elige una calicata para ajustarla.':!tieneXY(c)?`${c.id} no tiene coordenada. Centra el mapa en su lugar y presiona «Poner en el centro».`
    :`${c.id} · UTM ${c.zona} · E ${c.utme} · N ${c.utmn}`+(c.origen?(c.origen.lat?` · movida ${distM(c).toFixed(1)} m`:' · ubicada en el mapa'):c.acc?` · GPS ±${c.acc} m`:'');
  elP('m-cruz').style.display=c?'':'none';
  elP('m-centro').disabled=!c; elP('m-volver').disabled=!(c&&c.origen);
}
const distM=c=>L.latLng(num(c.origen.lat),num(c.origen.lng)).distanceTo([num(c.lat),num(c.lng)]);
async function moverCal(i,ll){
  const c=calsM()[i],antes={...c},u=llUTM(ll.lat,ll.lng);
  if(!c.origen)c.origen=Object.fromEntries(COORD.map(k=>[k,c[k]||'']));
  Object.assign(c,{lat:ll.lat.toFixed(6),lng:ll.lng.toFixed(6),acc:'',utme:String(u.E),utmn:String(u.N),zona:u.zona});
  await guardarMov(i,antes);
}
function ponerCentro(){if(calsM()[selM])moverCal(selM,mapa.getCenter());}
async function volverOriginal(){
  const c=calsM()[selM]; if(!c||!c.origen)return;
  const antes={...c}; Object.assign(c,c.origen); delete c.origen; await guardarMov(selM,antes);
  if(tieneXY(c))mapa.panTo([num(c.lat),num(c.lng)]);
}
async function guardarMov(i,antes){
  const p=proys[curP],c=p.cals[i];
  if(!await guardarLocal())p.cals[i]=antes;
  else if(SU){encolar({uid:c.uid,accion:'guardar',id:c.id,filas:filasSheet(c,p.nom,`${p.ano}-${p.cod}`)});showPend();procesarCola();}
  verMapa();
}
function salirMapa(){renCals();goTo('sdp');}

// ── KMZ ──
// Un KMZ es un ZIP con doc.kml. Se arma sin compresión para no depender de otra librería.
function crc32(b){let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0);}return ~c>>>0;}
function zipUno(nombre,texto){
  const e=new TextEncoder(),n=e.encode(nombre),d=e.encode(texto),crc=crc32(d);
  const cab=(firma,extra)=>{   // campos comunes a la cabecera local y a la del directorio
    const v=new DataView(new ArrayBuffer((extra?46:30))); let o=0;const w=(x,t)=>{t===4?v.setUint32(o,x,true):v.setUint16(o,x,true);o+=t;};
    w(firma,4);if(extra)w(20,2);w(20,2);w(0x800,2);w(0,2);w(0,2);w(0x21,2);w(crc,4);w(d.length,4);w(d.length,4);w(n.length,2);w(0,2);
    if(extra){w(0,2);w(0,2);w(0,2);w(0,4);w(0,4);}
    return v.buffer;
  };
  const f=new DataView(new ArrayBuffer(22)),ini=30+n.length+d.length;
  f.setUint32(0,0x06054b50,true);f.setUint16(8,1,true);f.setUint16(10,1,true);f.setUint32(12,46+n.length,true);f.setUint32(16,ini,true);
  return new Blob([cab(0x04034b50,false),n,d,cab(0x02014b50,true),n,f.buffer],{type:'application/vnd.google-earth.kmz'});
}
function kmlProyecto(p){
  // Caracteres de control: no se permiten en XML
  const x=t=>esc(String(t??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''));
  const pt=c=>{
    const hs=(c.hs||[]).map(h=>`H-${h.n}: ${h.ini||'?'} a ${h.fin||'?'} m, ${[h.us,h.ns||UM[h.us]].filter(Boolean).join(' ')||'sin clasificar'}`);
    const d=[`UTM ${c.zona}: E ${c.utme}, N ${c.utmn} (WGS84)`,c.fec&&`Fecha: ${c.fec}`,c.pt&&`Profundidad: ${c.pt} m`,`Nivel freático: ${txtNF(c.nf)}`,...hs,c.origen?'Posición ajustada en el mapa':''].filter(Boolean);
    return `<Placemark><name>${x(c.id)}</name><description>${x(d.map(esc).join('<br>'))}</description><styleUrl>#c</styleUrl><Point><coordinates>${num(c.lng)},${num(c.lat)},0</coordinates></Point></Placemark>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${x(p.nom)} - Calicatas</name><Style id="c"><IconStyle><color>ff2f8976</color><scale>1.2</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle></Style>${p.cals.filter(tieneXY).map(pt).join('')}</Document></kml>`;
}
async function exportarKMZ(){
  const p=proys[curP],con=calsM().filter(tieneXY),sin=calsM().filter(c=>!tieneXY(c)).map(c=>c.id);
  if(!con.length){showErr('⚠ Ninguna calicata tiene coordenada. Ubícalas en el mapa antes de exportar.');return;}
  if(sin.length)showErr(`⚠ Quedan fuera del KMZ por no tener coordenada: ${sin.join(', ')}`);
  const nombre=`${p.nom.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.-]+/g,'_')}_Calicatas.kmz`,blob=zipUno('doc.kml',kmlProyecto(p));
  const f=new File([blob],nombre,{type:blob.type});
  // En el celular abre el menú para compartir; si no se puede, lo descarga
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){
    try{await navigator.share({files:[f]});return;}catch(e){if(e.name==='AbortError')return;}
  }
  const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),60000);
  if(!sin.length)toast(`KMZ con ${con.length} calicata${con.length>1?'s':''} ✓`,'ok');
}
