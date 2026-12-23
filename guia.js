// GEOC — Guía de llenado del horizonte: marca en rojo lo que falta y pliega lo que ya se eligió.
// No cambia el orden del formulario ni impide guardar. Usa funciones de index.html y geoc_comun.js.

// Datos pendientes de un horizonte guardado o en edición: [[campo, nombre], ...].
// Las condiciones siguen a updC(): solo se pide lo que el formulario muestra según la granulometría.
function faltantes(h){
  const p=k=>parseFloat(h[k])||0, r=[], pide=(k,n,si=true)=>{if(si&&!String(h[k]??'').trim())r.push([k,n]);};
  pide('ini','desde');pide('fin','hasta');
  if(h.us==='COB-VEG')return r;
  const pG=p('pG'),pA=p('pA'),pF=p('pF'),grueso=pG>0||pA>0,fino=pF>0,roca=String(h.us||'').startsWith('ROCA');
  pide('tBol','tamaño de bolones',p('pBol')>0);
  if(!roca&&Math.abs(pG+pA+pF-100)>0.5)r.push(['gran','granulometría']);
  pide('tP','Tmáx partículas',pG>0);pide('tPr','T predominante',pG>0);
  pide('gq','graduación',grueso&&pF<=50);
  pide('ns','nombre del suelo');pide('cP','color principal');pide('cS','color secundario');pide('ol','olor');
  pide('di','dilatancia',pF>pG+pA&&h.ol!=='Orgánico'&&!/^(ROCA|RELL)/.test(h.us||''));   // la usa la sugerencia USCS
  pide('pl','plasticidad',fino);pide('fo','forma de partículas',grueso);pide('hu','humedad');
  pide('co','compacidad',pG+pA>50);pide('cn','consistencia',pF>50);
  pide('st','estructura');pide('ce','cementación');pide('or','origen');pide('mo','materia orgánica');pide('us','clasificación USCS');
  return r;
}
// Pendientes de los datos generales de la calicata: [id del campo, nombre]
const faltantesCal=c=>[['c-pt','profundidad total',c.pt],['chips-met','condición meteorológica',c.met],['c-nf','nivel freático',c.nf]].filter(x=>!x[2]);
const totalFaltas=cal=>faltantesCal(cal).length+(cal.hs||[]).reduce((s,h)=>s+faltantes(h).length,0);
const txtFaltas=n=>`${n===1?'Falta':'Faltan'} ${n} dato${n===1?'':'s'}`;

const CHIPS_G=['tip','gq','cP','cS','ol','di','rs','pl','fo','hu','co','cn','st','ce','or','mo'];
const OPCIONAL_G=['di','rs'];
const campoG=(n,k)=>k==='gran'?document.getElementById(`e${n}-pG`).closest('.g3')
  :CHIPS_G.includes(k)?document.getElementById(`chips-${k}-${n}`).closest('.ef')
  :document.getElementById({ini:`e${n}-i`,fin:`e${n}-f`}[k]||`e${n}-${k}`).closest('.fl,.ef');
const valorG=(n,k)=>k==='cS'?[gChip('cS-'+n),gChip('ma-'+n)].filter(Boolean).join(' · '):gChip(`${k}-${n}`);

// Deja listo un horizonte recién agregado: lo que ya viene lleno y lo opcional parte plegado
function prepararG(c){
  c.dataset.guia='1'; const n=c.dataset.id,nueva=vacioH(c);
  CHIPS_G.forEach(k=>{
    const f=campoG(n,k),l=f.querySelector('label'); f.classList.add('cp'); f.dataset.k=k;
    l.tabIndex=0; l.setAttribute('role','button');
    if(k==='tip'?!nueva:k==='di'||k==='rs'||valorG(n,k))f.classList.add('plg');
  });
}
// Marca los pendientes de los datos generales y devuelve cuántos son
function marcarFaltasCal(){
  const c=leerCalicataFormulario('',[],true).cal,f=faltantesCal(c);
  ['c-pt','chips-met','c-nf'].forEach(id=>document.getElementById(id).closest('.fl,.ef').classList.toggle('falta',f.some(x=>x[0]===id)));
  document.getElementById('nf-nd').classList.toggle('selected',c.nf===NF_ND);
  return f.length;
}
// Marca pendientes y actualiza el resumen de cada campo. Devuelve los pendientes por tarjeta.
function marcarFaltas(){
  const cs=tarjetas(); if(!cs.length)return[];
  cs.forEach(c=>{if(!c.dataset.guia)prepararG(c);});
  const hs=leerCalicataFormulario('',[],true).cal.hs;
  return cs.map((c,i)=>{
    const n=c.dataset.id,f=faltantes(hs[i]);
    c.querySelectorAll('.falta').forEach(x=>x.classList.remove('falta'));
    f.forEach(([k])=>campoG(n,k).classList.add('falta'));
    c.querySelectorAll('.cp').forEach(x=>{
      const k=x.dataset.k,v=valorG(n,k),l=x.querySelector('label'),op=OPCIONAL_G.includes(k)&&!f.some(y=>y[0]===k),t=v||(op?'opcional':'falta');
      if(!v&&!op)x.classList.remove('plg');   // lo pendiente siempre queda a la vista
      if(l.dataset.v!==t)l.dataset.v=t;
      l.setAttribute('aria-expanded',String(!x.classList.contains('plg')));
    });
    return f;
  });
}
function plegarG(x){
  const k=x.dataset.k,n=x.closest('.ec').dataset.id;
  if(!valorG(n,k)||(k==='cS'&&gChip('cS-'+n)!=='No aplica'&&!(gChip('cS-'+n)&&gChip('ma-'+n))))return;
  x.classList.add('plg'); marcarFaltas();
  // Si el campo quedó sobre el borde de la pantalla, se vuelve a él para no perder el lugar
  if(x.getBoundingClientRect().top<document.getElementById('hnav').getBoundingClientRect().bottom)irA(x);
}
(()=>{
  const ec=document.getElementById('ec');
  const abrir=l=>{const x=l.closest('.cp');if(x.classList.contains('plg'))x.classList.remove('plg');else plegarG(x);marcarFaltas();};
  ec.addEventListener('click',ev=>{
    const l=ev.target.closest('.cp>label'); if(l)return abrir(l);
    const ch=ev.target.closest('.cp .chip:not(.otro-chip)');
    if(ch)setTimeout(()=>{if(ch.isConnected)plegarG(ch.closest('.cp'));},250);   // se alcanza a ver la opción marcada
  });
  ec.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('.cp>label')){ev.preventDefault();abrir(ev.target);}});
  // «Otro...»: se pliega al terminar de escribir, con pausa para no mover el botón que se está tocando
  ec.addEventListener('change',ev=>{const o=ev.target.closest('.cp .oi');if(o)setTimeout(()=>{if(o.isConnected)plegarG(o.closest('.cp'));},400);});
  ec.addEventListener('input',()=>setTimeout(refNav,0));
})();
