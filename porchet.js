// GEOC — Ensayo de infiltración Porchet (cilindro excavado). Usa funciones de index.html y geoc_comun.js.
// Entre dos lecturas: f = R / (2·(t2−t1)) · ln((2·h1+R)/(2·h2+R)). Resultado: promedio simple de los intervalos, en mm/h.
// Cada cambio se guarda solo en el proyecto (p.porchet); no hay botón Guardar ni borrador.
let curE=null,_te=null,_reloj=null;
const elP=id=>document.getElementById(id);
const ensayo=()=>proys[curP].porchet[curE];

// Altura de agua (cm) de una lectura, o NaN si falta un dato
function alturaP(e,l){const v=num(l.v);return e.modo==='borde'?num(e.hoyo)-v:v;}
// Devuelve {fs:[f de cada lectura respecto de la anterior, o null], prom, error}
function calcPorchet(e){
  const R=num(e.diam)/2, fs=e.lec.map(()=>null); let error='',ant=null;
  const lec=e.lec.map((l,i)=>({t:num(l.t),h:alturaP(e,l),i})).filter(l=>!isNaN(l.t)&&e.lec[l.i].v!=='');
  if(!lec.length)return{fs,prom:null,error};
  if(!(R>0))error='Falta el diámetro de la excavación.';
  else if(e.modo==='borde'&&!(num(e.hoyo)>0))error='Falta la profundidad de la excavación.';
  else for(const l of lec){
    if(!(l.h>=0)){error=`Lectura ${l.i+1}: el nivel queda bajo el fondo de la excavación.`;break;}
    if(ant){
      if(l.t<=ant.t){error=`Lectura ${l.i+1}: el tiempo debe ser mayor que el de la lectura anterior.`;break;}
      if(l.h>ant.h){error=`Lectura ${l.i+1}: el nivel de agua subió. Si rellenaste con agua, registra otro ensayo.`;break;}
      fs[l.i]=R*10*60/(2*(l.t-ant.t))*Math.log((2*ant.h+R)/(2*l.h+R));   // cm y min a mm/h
    }
    ant=l;
  }
  const ok=fs.filter(f=>f!==null);
  return{fs,prom:!error&&ok.length?ok.reduce((a,b)=>a+b,0)/ok.length:null,error,n:ok.length};
}
const fmtF=f=>f===null?'—':f.toFixed(1);

// ── LISTA EN EL PROYECTO ──
function renPorchet(){
  const cont=elP('lista-por'); cont.innerHTML='';
  (proys[curP].porchet||[]).forEach((e,i)=>{
    const r=calcPorchet(e),b=document.createElement('button');
    b.type='button';b.className='coph';b.textContent=`Porchet ${e.id||'sin número'}`+(e.cal?` · Calicata ${e.cal}`:'');
    const s=document.createElement('small');
    s.textContent=[e.fec,e.t0&&!e.det?'midiendo':'',r.error?'revisar datos':r.prom===null?'sin resultado':`promedio ${fmtF(r.prom)} mm/h`].filter(Boolean).join(' · ');
    b.appendChild(s);b.onclick=()=>abrirPorchet(i);cont.appendChild(b);
  });
}
async function nuevoPorchet(){
  const p=proys[curP]; if(!p.porchet)p.porchet=[];
  let n=1; while(p.porchet.some(e=>e.id==='P-'+n))n++;
  p.porchet.push({uid:nuevoUID(),id:'P-'+n,cal:'',fec:hoyLocal(),prof:'',diam:'',modo:'altura',hoyo:'',sat:'',t0:null,det:false,lec:[],obs:''});
  await guardarLocal(); abrirPorchet(p.porchet.length-1);
}

// ── FORMULARIO ──
const CAMPOS_P={'p-id':'id','p-cal':'cal','p-fec':'fec','p-prof':'prof','p-diam':'diam','p-modo':'modo','p-hoyo':'hoyo','p-sat':'sat','p-obs':'obs'};
function abrirPorchet(i){
  curE=i; const e=ensayo(),s=elP('p-cal'); s.innerHTML='';
  const ids=(proys[curP].cals||[]).map(c=>c.id); if(e.cal&&!ids.includes(e.cal))ids.push(e.cal);
  [['','Ninguna'],...ids.map(x=>[x,x])].forEach(([v,t])=>s.add(new Option(t,v)));
  for(const k in CAMPOS_P)elP(k).value=e[CAMPOS_P[k]]||'';
  renLecturas(); goTo('spo'); window.scrollTo(0,0);
}
function renLecturas(){
  const e=ensayo(),tb=elP('p-lec'); tb.innerHTML='';
  e.lec.forEach((l,i)=>{
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${i+1}</td><td><input type="text" inputmode="decimal" aria-label="Tiempo de la lectura ${i+1}" data-k="t"></td><td><input type="text" inputmode="decimal" aria-label="Nivel de la lectura ${i+1}" data-k="v"></td><td class="pf"></td><td><button type="button" class="bdel" aria-label="Quitar lectura ${i+1}">×</button></td>`;
    tr.querySelectorAll('input').forEach(x=>{x.value=l[x.dataset.k];x.oninput=()=>{fmtDecLive(x);l[x.dataset.k]=x.value;cambioP();};});
    tr.querySelector('.bdel').onclick=()=>{e.lec.splice(i,1);renLecturas();cambioP();};
    tb.appendChild(tr);
  });
  verPorchet();
}
// Refresca resultado, textos y reloj sin tocar los campos que se están escribiendo
function verPorchet(){
  const e=ensayo(),r=calcPorchet(e);
  elP('por-tit').textContent=`Porchet ${e.id}`;
  elP('p-hoyo-c').style.display=e.modo==='borde'?'':'none';
  elP('p-th').textContent=e.modo==='borde'?'Borde a agua (cm)':'Altura agua (cm)';
  [...elP('p-lec').children].forEach((tr,i)=>tr.querySelector('.pf').textContent=fmtF(r.fs[i]));
  const c=elP('p-res'); c.className='pres'+(r.error?' mal':'');
  c.innerHTML=r.error?esc(r.error):r.prom===null?'Se necesitan al menos dos lecturas.':`<small>Infiltración promedio</small><b>${fmtF(r.prom)} mm/h</b><small>${r.n} intervalo${r.n>1?'s':''}</small>`;
  const corre=!!e.t0&&!e.det;
  elP('p-ini').style.display=corre||(!e.t0&&e.lec.length)?'none':'';
  elP('p-ini').textContent=e.t0?'Reanudar reloj':'Iniciar reloj';
  elP('p-corre').style.display=corre?'':'none';
  clearInterval(_reloj); if(corre){tic();_reloj=setInterval(tic,500);}
}
function tic(){
  if(curE===null){clearInterval(_reloj);return;}
  const s=Math.max(0,Math.floor((Date.now()-ensayo().t0)/1000)),d=x=>String(x).padStart(2,'0');
  elP('p-reloj').textContent=(s>=3600?Math.floor(s/3600)+':':'')+d(Math.floor(s/60)%60)+':'+d(s%60);
}
// Se guarda a más tardar 0,8 s después del primer cambio, aunque se siga escribiendo
function cambioP(){verPorchet();if(!_te)_te=setTimeout(guardarP,800);}
// Guarda ahora lo pendiente (al salir de la pantalla o de la app)
function guardarP(){if(!_te)return Promise.resolve(true);clearTimeout(_te);_te=null;return guardarLocal();}

// El reloj guarda la hora de inicio: sigue corriendo aunque se cierre la app
function iniciarReloj(){
  const e=ensayo();
  if(!e.t0){e.t0=Date.now();e.lec.push({t:'0.00',v:''});}
  e.det=false; renLecturas(); guardarLocal(); if(e.lec.length===1)elP('p-lec').querySelector('[data-k=v]').focus();
}
function marcarLectura(){
  const e=ensayo(); e.lec.push({t:((Date.now()-e.t0)/60000).toFixed(2),v:''});
  renLecturas(); guardarLocal(); elP('p-lec').lastChild.querySelector('[data-k=v]').focus();
}
function detenerReloj(){ensayo().det=true;verPorchet();guardarLocal();}
function lecturaManual(){ensayo().lec.push({t:'',v:''});renLecturas();cambioP();elP('p-lec').lastChild.querySelector('input').focus();}

async function salirPorchet(){
  const e=ensayo(),dup=proys[curP].porchet.some((x,i)=>i!==curE&&x.id.trim().toUpperCase()===e.id.trim().toUpperCase());
  if(!e.id.trim()||dup){showErr(dup?`⚠ Ya hay un ensayo ${e.id} en este proyecto. Cambia el número.`:'⚠ Falta el número del ensayo.');return;}
  if(!await guardarP())return;
  clearInterval(_reloj); curE=null; renPorchet(); goTo('sdp');
}
async function eliminarPorchet(){
  elP('modal-pdel').classList.remove('active');
  const p=proys[curP],[q]=p.porchet.splice(curE,1);
  if(!await guardarLocal()){p.porchet.splice(curE,0,q);return;}
  clearTimeout(_te);_te=null;clearInterval(_reloj);curE=null;renPorchet();goTo('sdp');toast(`Ensayo ${q.id} eliminado`,'ok');
}

// ── PDF ──
function hojaPorchet(pr,e,cont){
  const r=calcPorchet(e),V='#76892F',VO='#5A6A1A',VF='#EDF1E0',B='border:0.5px solid #ccc;padding:4px 6px;font-size:10px;';
  const cal=(pr.cals||[]).find(c=>c.id===e.cal);
  const par=(a,b)=>`<tr><td style="${B}width:50mm;background:${VF};color:${VO};font-weight:bold">${a}</td><td style="${B}">${esc(b)||'—'}</td></tr>`;
  const tabla=(t,h)=>`<div style="background:${V};color:#fff;font-weight:bold;font-size:11px;padding:3px 6px">${t}</div><table style="width:100%;border-collapse:collapse;margin-bottom:5mm">${h}</table>`;
  const fila=(xs,tg)=>`<tr>${xs.map(x=>`<${tg} style="${B}text-align:center">${x}</${tg}>`).join('')}</tr>`;
  const pg=document.createElement('div');pg.className='pp carta';
  pg.innerHTML=`<div class="ppin" style="display:flex;flex-direction:column;flex:1">
    <div style="display:flex;align-items:center;border:1.5px solid ${VO};background:${VF};padding:4px 8px;margin-bottom:5mm"><img src="${LOGO}" style="height:12mm;margin-right:10px"><div><div style="font-size:13px;font-weight:bold;color:${VO}">Ensayo de infiltración Porchet ${esc(e.id)}</div><div style="font-size:10px;color:#666">${esc(pr.nom)}</div></div></div>`
    +tabla('Antecedentes',par('Código de proyecto',`${pr.ano||''}-${pr.cod||''}`)+par('OT',pr.ot)+par('Comuna',pr.com)+par('Fecha',e.fec)+par('Calicata asociada',e.cal)+(cal&&cal.utme?par('UTM de la calicata',`${cal.zona} · E ${cal.utme} · N ${cal.utmn}`):'')+par('Profundidad del ensayo (m)',e.prof)+par('Diámetro de la excavación (cm)',e.diam)+(e.modo==='borde'?par('Profundidad de la excavación (cm)',e.hoyo):'')+par('Saturación previa',e.sat))
    +tabla('Lecturas',fila(['N°','Tiempo (min)','Altura de agua (cm)','Infiltración (mm/h)'],'th')+e.lec.map((l,i)=>{const h=alturaP(e,l);return fila([i+1,esc(l.t),l.v===''||isNaN(h)?'—':h.toFixed(2),fmtF(r.fs[i])],'td');}).join(''))
    +`<div style="border:1.5px solid ${VO};padding:8px;text-align:center;font-size:14px;font-weight:bold;color:${VO};margin-bottom:3mm">${r.prom===null?'Sin resultado. '+esc(r.error):`Infiltración promedio: ${fmtF(r.prom)} mm/h`}</div>
    <div style="font-size:9px;color:#555;margin-bottom:5mm">f = R / (2·(t2 − t1)) · ln((2·h1 + R) / (2·h2 + R)), con R: radio de la excavación y h: altura de agua. Resultado: promedio simple de los intervalos.</div>`
    +tabla('Observaciones',`<tr><td style="${B}height:14mm;vertical-align:top;white-space:pre-wrap">${esc(e.obs)}</td></tr>`)+'</div>';
  cont.appendChild(pg);ajustarHoja(pg);
}
async function pdfPorchet(){
  await guardarP(); const pr=proys[curP],e=ensayo(),cont=elP('pdfct'); cont.innerHTML='';
  hojaPorchet(pr,e,cont); imprimir(`${pr.nom.replace(/\s+/g,'_')}_Porchet_${e.id}`);
}

for(const k in CAMPOS_P)elP(k).addEventListener('input',ev=>{
  if(ev.target.inputMode==='decimal')fmtDecLive(ev.target);
  ensayo()[CAMPOS_P[k]]=ev.target.value;cambioP();
});
window.addEventListener('pagehide',guardarP);
document.addEventListener('visibilitychange',()=>{if(document.hidden)guardarP();});
