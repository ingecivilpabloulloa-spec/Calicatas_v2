/* GEOC — Código común de Calicatas V2 (prueba 2, 23-12-2026). Parte de la v7.1.
   V2: los botones se pueden desmarcar y reemplazan al texto de "Otro..."; los textos con comillas o signos < > se conservan;
       la cota de muestra se valida con las cotas actuales del horizonte; no se guarda "hasta" menor o igual que "desde";
       lectura del formulario como borrador, sin validar.
   v7.1: nuevo tipo de horizonte "Relleno no controlado" (código RELL-NC = relleno artificial no controlado),
         en Tipo de horizonte, Origen y lista USCS > Otros. No exige graduación ni USCS de matriz.
   Formulario de calicata (horizontes, chips, validaciones), filas para el Sheet y PDF de estratigrafía.
   Lo cargan index.html y panel_oficina_geoc.html: un cambio aquí aplica a ambos.
   Requiere que la página defina toast(msg,tipo) y showErr(msg). */
const GEOC_COMUN_VERSION='V2-4';
const LOGO='./geoc_logo.png';
const UM={GW:'Grava bien graduada',GP:'Grava mal graduada',GM:'Grava limosa',GC:'Grava arcillosa','GW-GM':'Grava bien grad. con limo','GW-GC':'Grava bien grad. con arcilla','GP-GM':'Grava mal grad. con limo','GP-GC':'Grava mal grad. con arcilla',SW:'Arena bien graduada',SP:'Arena mal graduada',SM:'Arena limosa',SC:'Arena arcillosa','SW-SM':'Arena bien grad. con limo','SW-SC':'Arena bien grad. con arcilla','SP-SM':'Arena mal grad. con limo','SP-SC':'Arena mal grad. con arcilla',ML:'Limo de baja plasticidad',CL:'Arcilla de baja-media plasticidad',OL:'Suelo orgánico de baja plast.',MH:'Limo de alta plasticidad',CH:'Arcilla de alta plasticidad',OH:'Suelo orgánico de alta plast.',PT:'Turba','ROCA-SED':'Roca sedimentaria','ROCA-IGN':'Roca ígnea','ROCA-MET':'Roca metamórfica','RELL-C':'Relleno controlado','RELL-NC':'Relleno artificial no controlado','RELL-CONT':'Relleno contaminado','COB-VEG':'Cobertura vegetal',OTRO:'Otro'};
const NL=['Trumao','Ñadis','Caliche','Pumicita','Mazacote','Relleno artificial'];
const CLS=[{n:'Café rojizo oscuro',c:'#5D2E1A'},{n:'Café rojizo',c:'#8B3A1F'},{n:'Café',c:'#8B5E3C'},{n:'Café claro',c:'#C4924F'},{n:'Café amarillento',c:'#C4A35A'},{n:'Amarillo pardo',c:'#C9B458'},{n:'Gris oscuro',c:'#555'},{n:'Gris',c:'#888'},{n:'Gris claro',c:'#BBB'},{n:'Negro',c:'#111'},{n:'Rojo',c:'#922'},{n:'Verde olivo',c:'#6B7A2A'},{n:'Naranja',c:'#C2622D'}];
const FOTO_LABELS=['Panorámica calicata','Lado Norte','Lado Sur','Lado Este','Lado Oeste'];
let eN=0;
// Número escrito con punto o coma
const num=v=>parseFloat(String(v??'').replace(',','.'));
// Escapa todos los textos de un objeto antes de armar HTML (no toca las fotos)
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
function escObj(o){
  if(typeof o==='string')return /^data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]*$/.test(o)?o:esc(o);
  if(Array.isArray(o))return o.map(escObj);
  if(o&&typeof o==='object')return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,escObj(v)]));
  return o;
}

// ── 2 DECIMALES ──
function fmtDec(inp){
  if(inp.value===''||inp.value===null)return;
  const v=parseFloat(String(inp.value).replace(',','.'));
  if(!isNaN(v))inp.value=v.toFixed(2);
}
// Limpia mientras escribe: solo dígitos, punto y coma
function fmtDecLive(inp){
  let v=inp.value.replace(',','.');
  // quitar caracteres no numéricos excepto punto y signo negativo al inicio
  v=v.replace(/[^0-9.\-]/g,'');
  inp.value=v;
}

// ── CHIPS ──
function mkChips(ops,nm,allowO=false){
  let h=`<div class="chips" id="chips-${nm}">`;
  ops.forEach(o=>{h+=`<span class="chip" onclick="togC(this,'${nm}')">${o}</span>`;});
  if(allowO)h+=`<span class="chip otro-chip" onclick="togO('${nm}')">Otro...</span>`;
  h+='</div>';
  if(allowO)h+=`<input class="oi" id="otro-${nm}" placeholder="Especificar...">`;
  return h;
}
function mkCol(nm,noAplica){
  let h=`<div class="chips" id="chips-${nm}">`;
  if(noAplica)h+=`<span class="chip" onclick="togC(this,'${nm}')">No aplica</span>`;
  CLS.forEach(c=>{h+=`<span class="chip" onclick="togC(this,'${nm}')" style="display:flex;align-items:center"><span class="cdot" style="background:${c.c}"></span>${c.n}</span>`;});
  h+=`<span class="chip otro-chip" onclick="togO('${nm}')">Munsell...</span></div><input class="oi" id="otro-${nm}" placeholder="Ej: 10YR 4/2">`;
  return h;
}
function togC(el,nm){
  const estaba=el.classList.contains('selected');
  document.querySelectorAll(`#chips-${nm} .chip:not(.otro-chip)`).forEach(c=>c.classList.remove('selected'));
  if(!estaba)el.classList.add('selected');
  const o=document.getElementById('otro-'+nm); if(o)o.style.display='none';   // el botón reemplaza al texto de "Otro..."
  // Sin color secundario no hay manchas ni bandas, y al revés
  const c=nm.match(/^(cS|ma)-(\d+)$/);
  if(c&&!estaba&&gChip('cS-'+c[2])==='No aplica'){
    const quitar=c[1]==='cS'?'ma':'cS';
    document.querySelectorAll(`#chips-${quitar}-${c[2]} .chip`).forEach(x=>x.classList.remove('selected'));
  }
  const m=nm.match(/^(gq|pl|di|ol)-(\d+)$/);
  if(m)setTimeout(()=>sugerirUSCS(parseInt(m[2])),50);
}
function togO(nm){
  const i=document.getElementById('otro-'+nm);
  i.style.display=i.style.display==='block'?'none':'block';
  if(i.style.display==='block'){
    document.querySelectorAll(`#chips-${nm} .chip:not(.otro-chip)`).forEach(c=>c.classList.remove('selected'));
    i.focus();
  }
}
function gChip(nm){
  const s=document.querySelector(`#chips-${nm} .chip.selected:not(.otro-chip)`);
  const o=document.getElementById('otro-'+nm);
  if(o&&o.style.display==='block'&&o.value.trim())return o.value.trim();
  return s?s.textContent.trim():'';
}
function selChip(nm,val){
  if(!val)return;
  const chips=document.querySelectorAll(`#chips-${nm} .chip:not(.otro-chip)`);
  let found=false;
  chips.forEach(c=>{
    if(c.textContent.trim()===val){c.classList.add('selected');found=true;}
    else c.classList.remove('selected');
  });
  if(!found){
    // buscar otro
    const oi=document.getElementById('otro-'+nm);
    if(oi){oi.style.display='block';oi.value=val;}
    else{
      // Sin opción "Otro": se agrega un botón con el valor guardado para no perderlo al volver a guardar
      const cont=document.getElementById('chips-'+nm);
      if(cont){const ch=document.createElement('span');ch.className='chip selected';ch.textContent=val;ch.title='Valor guardado anteriormente';ch.onclick=()=>togC(ch,nm);cont.appendChild(ch);}
    }
  }
}

// ── TIPO HORIZONTE ──
function togTip(el,n,tipo){
  document.querySelectorAll(`#chips-tip-${n} .chip`).forEach(c=>c.classList.remove('selected'));
  el.classList.add('selected');
  const tec=document.getElementById(`blk-tec-${n}`);
  const obsVeg=document.getElementById(`blk-veg-${n}`);
  const uscsEl=document.getElementById(`e${n}-us`);
  if(tipo==='veg'){
    if(tec)tec.style.display='none';
    if(obsVeg)obsVeg.style.display='';
    if(uscsEl)uscsEl.value='COB-VEG';
  }else{
    if(tec)tec.style.display='';
    if(obsVeg)obsVeg.style.display='none';
    if(tipo==='rc'&&uscsEl)uscsEl.value='RELL-C';
    else if(tipo==='rnc'&&uscsEl)uscsEl.value='RELL-NC';
    else if(tipo==='rco'&&uscsEl)uscsEl.value='RELL-CONT';
    else if(uscsEl&&['COB-VEG','RELL-C','RELL-NC','RELL-CONT'].includes(uscsEl.value))uscsEl.value='';
    updC(n);
  }
}

// ── ACTUALIZAR CAMPOS SEGÚN GRADUACIÓN ──
function updC(n){
  const pG=parseFloat(document.getElementById(`e${n}-pG`)?.value)||0;
  const pA=parseFloat(document.getElementById(`e${n}-pA`)?.value)||0;
  const pF=parseFloat(document.getElementById(`e${n}-pF`)?.value)||0;
  const tot=pG+pA+pF;
  const gt=document.getElementById(`gt-${n}`);
  if(gt){
    if(tot===0){gt.className='gt warn';gt.textContent='Ingrese % gravas + arenas + finos = 100%';}
    else if(Math.abs(tot-100)<0.5){gt.className='gt ok';gt.textContent=`✓ Graduación: ${tot.toFixed(0)}% (correcto)`;}
    else{gt.className='gt err';gt.textContent=`⚠ Graduación: ${tot.toFixed(0)}% — debe sumar 100%`;}
  }
  const sh=(id,c)=>{const e=document.getElementById(id);if(e)e.style.display=c?'':'none';};
  const tG=pG>0||pA>0,tF=pF>0,mG=(pG+pA)>50,mF=pF>50;
  sh(`blk-tmx-${n}`,tG&&pG>0);
  sh(`blk-gq-${n}`,tG&&!mF);
  sh(`blk-fo-${n}`,tG);
  sh(`blk-pl-${n}`,tF);
  sh(`blk-di-${n}`,tF);
  sh(`blk-rs-${n}`,tF);
  sh(`blk-co-${n}`,mG);
  sh(`blk-cn-${n}`,mF);
  sugerirUSCS(n);
}

// ── SUGERENCIA USCS ──
function sugerirUSCS(n){
  const pG=parseFloat(document.getElementById(`e${n}-pG`)?.value)||0;
  const pA=parseFloat(document.getElementById(`e${n}-pA`)?.value)||0;
  const pF=parseFloat(document.getElementById(`e${n}-pF`)?.value)||0;
  const tot=pG+pA+pF;
  const sugEl=document.getElementById(`sug-${n}`);
  const uscsEl=document.getElementById(`e${n}-us`);
  if(!sugEl||!uscsEl||tot<10)return;
  const tipChip=document.querySelector(`#chips-tip-${n} .chip.selected`);
  if(tipChip&&tipChip.textContent.includes('vegetal'))return;
  const gq=gChip('gq-'+n),pl=gChip('pl-'+n),di=gChip('di-'+n),ol=gChip('ol-'+n);
  let sug='';
  if(pG+pA>=pF){
    const fam=pG>=pA?'G':'S';
    if(pF<5){sug=fam+(gq==='Bien graduada'?'W':'P');}
    else if(pF>12){const esC=pl==='Media'||pl==='Media a Alta'||pl==='Alta';sug=fam+(esC?'C':'M');}
    else{const esC=pl==='Media'||pl==='Media a Alta'||pl==='Alta';sug=fam+(gq==='Bien graduada'?'W':'P')+'-'+fam+(esC?'C':'M');}
  }else{
    const esOrg=ol==='Orgánico';
    // Sin plasticidad y dilatancia no se distingue limo de arcilla: se piden en vez de suponer arcilla
    const falta=[!pl&&'plasticidad',!esOrg&&!di&&'dilatancia'].filter(Boolean);
    if(falta.length||(!esOrg&&di==='No realizado')){
      sugEl.style.display=uscsEl.value?'none':'block';
      sugEl.textContent=falta.length?`Para sugerir la clasificación USCS, indica ${falta.join(' y ')}.`:'Sin el ensayo de dilatancia no se puede sugerir entre limo y arcilla. Elige la clasificación.';
      return;
    }
    const altaP=pl==='Alta'||pl==='Media a Alta',dilR=di==='Rápida'||di==='Lenta';
    if(esOrg){sug=altaP?'OH':'OL';}
    else if(altaP){sug=dilR?'MH':'CH';}
    else{sug=dilR?'ML':'CL';}
    if(esOrg&&(pl==='Nula'||pl==='Baja'||pl==='NP'))sug='PT';
  }
  if(sug&&UM[sug]){
    sugEl.style.display='block';
    sugEl.innerHTML=`💡 Sugerida: <b>${sug}</b> — ${UM[sug]}. <button onclick="aplicarSug(${n},'${sug}')" style="margin-left:8px;padding:3px 10px;border:0.5px solid var(--v);border-radius:6px;background:#fff;color:var(--vo);font-size:12px;cursor:pointer">Aplicar</button>`;
  }
}
function aplicarSug(n,sug){
  const el=document.getElementById(`e${n}-us`);if(el)el.value=sug;
  const s=document.getElementById(`sug-${n}`);if(s)s.style.display='none';
  toast('USCS aplicado: '+sug,'ok');
}

// ── VALIDACIÓN COTAS ──
// Revisa las cotas de todos los horizontes. Devuelve [{id,i,k,msg,val?}] con los errores entre horizontes:
// k = campo con problema ('i' desde, 'f' hasta) y val = la cota que lo corrige, cuando es una sola.
function erroresCotas(){
  const errs=[];let ant=0,sigue=true;   // sigue: el horizonte anterior tiene "hasta" válido para comparar
  document.querySelectorAll('.ec').forEach((card,i)=>{
    const id=card.dataset.id,ini=num(document.getElementById(`e${id}-i`).value),fin=num(document.getElementById(`e${id}-f`).value);
    if(sigue&&!isNaN(ini)&&Math.abs(ini-ant)>0.001)errs.push({id,i,k:'i',val:ant.toFixed(2),
      msg:i===0?`H-1 debe partir en 0.00 m`:`H-${i+1} parte en ${ini.toFixed(2)} m, pero H-${i} termina en ${ant.toFixed(2)} m`});
    if(!isNaN(ini)&&!isNaN(fin)&&fin<=ini)errs.push({id,i,k:'f',msg:`En H-${i+1}, "hasta" debe ser mayor que "desde"`});
    sigue=!isNaN(fin); ant=fin;
  });
  return errs;
}
function valCotas(){
  const cards=[...document.querySelectorAll('.ec')],pt=num(document.getElementById('c-pt').value);
  const campo=(c,k)=>document.getElementById(`e${c.dataset.id}-${k}`);
  // Si cambia "hasta", el "desde" siguiente lo acompaña mientras esté vacío o coincida con el valor anterior
  cards.forEach((c,i)=>{
    const f=campo(c,'f'),fin=num(f.value); if(isNaN(fin))return;
    const sig=cards[i+1]&&campo(cards[i+1],'i');
    if(sig&&(sig.value===''||(f.dataset.prev&&Math.abs(num(sig.value)-num(f.dataset.prev))<0.001)))sig.value=fin.toFixed(2);
    f.dataset.prev=fin;
  });
  const errs=erroresCotas();
  cards.forEach(c=>{
    const id=c.dataset.id,mios=errs.filter(e=>e.id===id),ini=num(campo(c,'i').value),fin=num(campo(c,'f').value);
    ['i','f'].forEach(k=>campo(c,k).classList.toggle('ce',mios.some(e=>e.k===k)));
    document.getElementById(`e${id}-e`).textContent=fin>ini?(fin-ini).toFixed(2)+'m':'—';
    // Aviso junto a los campos. Solo se rehace si cambió: así no se pierde el toque en su botón
    const av=document.getElementById(`e${id}-cm`),clave=mios.map(e=>e.msg).join('|');
    if(av.dataset.m!==clave){
      av.dataset.m=clave; av.innerHTML=''; av.style.display=clave?'':'none';
      mios.forEach(e=>{
        const d=document.createElement('div'); d.textContent='⚠ '+e.msg+'. '; av.appendChild(d);
        if(e.val!==undefined){const b=document.createElement('button');b.type='button';b.className='btn btn-s';b.style.cssText='display:block;margin:6px 0';
          b.textContent=`Usar ${e.val} m`;b.onclick=()=>{campo(c,'i').value=e.val;valCotas();campo(c,'i').dispatchEvent(new Event('input',{bubbles:true}));};d.appendChild(b);}
      });
    }
  });
  const txt=errs.map(e=>e.msg),ult=cards.length?num(campo(cards[cards.length-1],'f').value):NaN;
  if(!isNaN(pt)&&!isNaN(ult)&&Math.abs(ult-pt)>0.001)txt.push(`El último horizonte termina en ${ult.toFixed(2)} m y la profundidad total es ${pt.toFixed(2)} m`);
  const el=document.getElementById('vc');
  const completas=cards.length&&cards.every(c=>campo(c,'i').value!==''&&campo(c,'f').value!=='');
  if(txt.length){el.className='vm err';el.innerHTML=txt.map(e=>'⚠ '+e).join('<br>');}
  else if(completas){el.className='vm ok';el.textContent='✓ Cotas correctas';}
  else{el.className='vm';el.textContent='';}
}

// ── AGREGAR ESTRATO ──
function addE(data){
  eN++;
  const n=eN,cards=document.querySelectorAll('.ec');
  let is='',fs='';
  if(!data&&cards.length){const lid=cards[cards.length-1].dataset.id,lf=document.getElementById(`e${lid}-f`)?.value;if(lf){is=lf;}}
  if(data&&data.ini)is=data.ini;
  if(!is&&!cards.length)is='0.00';   // el primer horizonte parte en la superficie
  if(data&&data.fin)fs=data.fin;
  const div=document.createElement('div');div.className='ec';div.dataset.id=n;div.id=`est-${n}`;
  div.innerHTML=`
  <div class="eh"><span>Horizonte ${n} <span class="espb" id="e${n}-e">—</span></span><button onclick="delE(${n})">Eliminar</button></div>
  <div class="efr">
    <div class="fl"><label>Desde (m)</label><input type="text" inputmode="decimal" id="e${n}-i" value="${is}" placeholder="Falta" oninput="fmtDecLive(this);valCotas()" onblur="fmtDec(this);valCotas()"></div>
    <div class="fl"><label>Hasta (m)</label><input type="text" inputmode="decimal" id="e${n}-f" value="${fs}" placeholder="Falta" oninput="fmtDecLive(this);valCotas();updC(${n})" onblur="fmtDec(this);valCotas();updC(${n})"></div>
  </div>
  <div id="e${n}-cm" style="display:none;color:#c62828;font-size:13px;font-weight:600;margin-bottom:10px"></div>
  <div class="ef">
    <label>Tipo de horizonte</label>
    <div class="chips" id="chips-tip-${n}">
      <span class="chip selected" onclick="togTip(this,${n},'nat')">Suelo natural</span>
      <span class="chip" onclick="togTip(this,${n},'veg')">Cobertura vegetal</span>
      <span class="chip" onclick="togTip(this,${n},'rc')">Relleno controlado</span>
      <span class="chip" onclick="togTip(this,${n},'rnc')">Relleno no controlado</span>
      <span class="chip" onclick="togTip(this,${n},'rco')">Relleno contaminado</span>
    </div>
  </div>
  <div id="blk-veg-${n}" style="display:none" class="ef">
    <label>Observaciones (cobertura vegetal)</label>
    <textarea id="e${n}-obs-veg" placeholder="Espesor de raíces, tipo de vegetación..."></textarea>
  </div>
  <div id="blk-tec-${n}">
    <div class="efr">
      <div class="fl"><label>% Bolones (&gt;3")</label><input type="number" id="e${n}-pBol" placeholder="0" min="0" max="100"></div>
      <div class="fl"><label>Tmáx Bolones</label><input type="text" id="e${n}-tBol" placeholder='Ej: 6"'></div>
    </div>
    <div class="g3">
      <div class="fl"><label>% Gravas</label><input type="number" id="e${n}-pG" placeholder="0" min="0" max="100" oninput="updC(${n})" onblur="updC(${n})"></div>
      <div class="fl"><label>% Arenas</label><input type="number" id="e${n}-pA" placeholder="0" min="0" max="100" oninput="updC(${n})" onblur="updC(${n})"></div>
      <div class="fl"><label>% Finos</label><input type="number" id="e${n}-pF" placeholder="0" min="0" max="100" oninput="updC(${n})" onblur="updC(${n})"></div>
    </div>
    <div class="gt warn" id="gt-${n}">Ingrese % gravas + arenas + finos = 100%</div>
    <div id="blk-tmx-${n}" class="efr" style="display:none">
      <div class="fl"><label>Tmáx Partículas</label><input type="text" id="e${n}-tP" placeholder='Ej: 3"'></div>
      <div class="fl"><label>T Predominante</label><input type="text" id="e${n}-tPr" placeholder='Ej: 1"'></div>
    </div>
    <div id="blk-gq-${n}" class="ef" style="display:none">
      <label>Graduación (solo gruesos)</label>
      ${mkChips(['Bien graduada','Mal graduada'],'gq-'+n)}
    </div>
    <div class="ef"><label>Nombre del suelo</label><input type="text" id="e${n}-ns" placeholder="Ej: Limo arcilloso con gravas dispersas"></div>
    <div class="ef"><label>Nombre local o típico</label>
      <select id="e${n}-nl">
        <option value="">— ninguno —</option>
        ${NL.map(l=>`<option value="${l}">${l}</option>`).join('')}
        <option value="__o__">Otro...</option>
      </select>
      <input type="text" id="e${n}-nlo" placeholder="Especificar..." style="display:none;margin-top:6px">
    </div>
    <div class="ef"><label>Color principal</label>${mkCol('cP-'+n)}</div>
    <div class="ef"><label>Color secundario</label>${mkCol('cS-'+n,true)}
      <div style="margin-top:7px">${mkChips(['Con manchas','Con bandas'],'ma-'+n)}</div>
    </div>
    <div class="ef"><label>Olor</label>${mkChips(['Ninguno','Térreo','Orgánico'],'ol-'+n,true)}</div>
    <div id="blk-di-${n}" class="ef" style="display:none"><label>Dilatancia</label>${mkChips(['Nula','Lenta','Rápida','No realizado'],'di-'+n)}</div>
    <div id="blk-rs-${n}" class="ef" style="display:none"><label>Resistencia seca</label>${mkChips(['Nula','Nula a Muy baja','Muy baja','Muy baja a Baja','Baja','Baja a Media','Media','Media a Alta','Alta','Alta a Muy alta','Muy alta','No realizado'],'rs-'+n)}</div>
    <div id="blk-pl-${n}" class="ef" style="display:none"><label>Plasticidad</label>${mkChips(['Nula','Nula a Baja','Baja','Baja a Media','Media','Media a Alta','Alta','NP'],'pl-'+n)}</div>
    <div id="blk-fo-${n}" class="ef" style="display:none"><label>Forma de partículas</label>${mkChips(['Angular','Angular a Subangular','Subangular','Subangular a Subredondeado','Subredondeado','Subredondeado a Redondeado','Redondeado','No aplica'],'fo-'+n)}</div>
    <div class="ef"><label>Humedad</label>${mkChips(['Seco','Seco a Húmedo','Húmedo','Húmedo a Mojado','Mojado','Mojado a Saturado','Saturado'],'hu-'+n)}</div>
    <div id="blk-co-${n}" class="ef" style="display:none"><label>Compacidad</label>${mkChips(['Suelta','Suelta a Media','Media','Media a Densa','Densa'],'co-'+n)}</div>
    <div id="blk-cn-${n}" class="ef" style="display:none"><label>Consistencia</label>${mkChips(['Muy blanda','Muy blanda a Blanda','Blanda','Blanda a Media','Media','Media a Firme','Firme','Firme a Muy firme','Muy firme','Muy firme a Dura','Dura'],'cn-'+n)}</div>
    <div class="ef"><label>Estructura</label>${mkChips(['Homogéneo','Granular simple','Estratificado','Laminado','Fisurado','Adobe','Lenticular','Vesicular','Migajón','Poroso'],'st-'+n,true)}</div>
    <div class="ef"><label>Cementación</label>${mkChips(['Nula','Débil','Moderada','Fuerte'],'ce-'+n)}</div>
    <div class="ef"><label>Origen</label>${mkChips(['Residual','Transportado','Relleno controlado','Relleno no controlado','Relleno contaminado'],'or-'+n,true)}</div>
    <div class="ef"><label>Materia orgánica / raíces</label>${mkChips(['Sin indicios','Raicillas dispersas','Raíces medianas','Abundante materia orgánica'],'mo-'+n,true)}</div>
    <div class="sug-box" id="sug-${n}"></div>
    <div class="ef"><label>Clasificación USCS</label>
      <select id="e${n}-us">
        <option value="">— seleccionar o usar sugerencia —</option>
        <optgroup label="Gravas simples"><option value="GW">GW — Grava bien graduada</option><option value="GP">GP — Grava mal graduada</option><option value="GM">GM — Grava limosa</option><option value="GC">GC — Grava arcillosa</option></optgroup>
        <optgroup label="Gravas dobles"><option value="GW-GM">GW-GM</option><option value="GW-GC">GW-GC</option><option value="GP-GM">GP-GM</option><option value="GP-GC">GP-GC</option></optgroup>
        <optgroup label="Arenas simples"><option value="SW">SW — Arena bien graduada</option><option value="SP">SP — Arena mal graduada</option><option value="SM">SM — Arena limosa</option><option value="SC">SC — Arena arcillosa</option></optgroup>
        <optgroup label="Arenas dobles"><option value="SW-SM">SW-SM</option><option value="SW-SC">SW-SC</option><option value="SP-SM">SP-SM</option><option value="SP-SC">SP-SC</option></optgroup>
        <optgroup label="Suelos finos"><option value="ML">ML — Limo baja plast.</option><option value="CL">CL — Arcilla baja-media</option><option value="OL">OL — Org. baja plast.</option><option value="MH">MH — Limo alta plast.</option><option value="CH">CH — Arcilla alta plast.</option><option value="OH">OH — Org. alta plast.</option><option value="PT">PT — Turba</option></optgroup>
        <optgroup label="Roca"><option value="ROCA-SED">Roca sedimentaria</option><option value="ROCA-IGN">Roca ígnea</option><option value="ROCA-MET">Roca metamórfica</option></optgroup>
        <optgroup label="Otros"><option value="RELL-C">Relleno controlado</option><option value="RELL-NC">Relleno artificial no controlado</option><option value="RELL-CONT">Relleno contaminado</option><option value="COB-VEG">Cobertura vegetal</option><option value="OTRO">Otro</option></optgroup>
      </select>
    </div>
  </div>
  <div class="ef"><label>Muestras del horizonte</label>
    <div id="ms-${n}"></div>
    <div class="magr">${TIPOS_M.map(t=>`<button type="button" class="bam" onclick="addM(${n},'${t}')">+ ${t}</button>`).join('')}</div>
  </div>
  <div class="ef"><label>Observaciones del horizonte</label><textarea id="e${n}-obs" placeholder="Inclusiones, transiciones..."></textarea></div>
  `;
  document.getElementById('ec').appendChild(div);
  document.getElementById(`e${n}-nl`).addEventListener('change',()=>togNL(n));
  // Si hay datos, cargarlos
  if(data)cargarHorizonte(n,data);
  valCotas();
}
function cargarHorizonte(n,h){
  // Tipo de horizonte
  if(h.us==='COB-VEG'){
    const tipChips=document.querySelectorAll(`#chips-tip-${n} .chip`);
    tipChips.forEach(c=>{c.classList.remove('selected');if(c.textContent.includes('vegetal'))c.classList.add('selected');});
    const tec=document.getElementById(`blk-tec-${n}`),obsVeg=document.getElementById(`blk-veg-${n}`);
    if(tec)tec.style.display='none';if(obsVeg)obsVeg.style.display='';
  }else if(h.us==='RELL-C'){
    const tc=document.querySelectorAll(`#chips-tip-${n} .chip`);
    tc.forEach(c=>{c.classList.remove('selected');if(c.textContent.includes('Relleno controlado'))c.classList.add('selected');});
  }else if(h.us==='RELL-NC'){
    const tc=document.querySelectorAll(`#chips-tip-${n} .chip`);
    tc.forEach(c=>{c.classList.remove('selected');if(c.textContent.includes('Relleno no controlado'))c.classList.add('selected');});
  }else if(h.us==='RELL-CONT'){
    const tc=document.querySelectorAll(`#chips-tip-${n} .chip`);
    tc.forEach(c=>{c.classList.remove('selected');if(c.textContent.includes('Relleno contaminado'))c.classList.add('selected');});
  }
  const sv=(id,v)=>{const e=document.getElementById(id);if(e&&v!==undefined)e.value=v;};
  if(h.ini)sv(`e${n}-i`,h.ini);sv(`e${n}-f`,h.fin);
  sv(`e${n}-pBol`,h.pBol);sv(`e${n}-tBol`,h.tBol);
  sv(`e${n}-pG`,h.pG);sv(`e${n}-pA`,h.pA);sv(`e${n}-pF`,h.pF);
  sv(`e${n}-tP`,h.tP);sv(`e${n}-tPr`,h.tPr);
  sv(`e${n}-ns`,h.ns);sv(`e${n}-obs`,h.obs);sv(`e${n}-obs-veg`,h.obsVeg);
  // Nombre local
  const nlSel=document.getElementById(`e${n}-nl`);
  if(nlSel&&h.nl){
    const opt=[...nlSel.options].find(o=>o.value===h.nl);
    if(opt)nlSel.value=h.nl;
    else{nlSel.value='__o__';const nlo=document.getElementById(`e${n}-nlo`);if(nlo){nlo.style.display='block';nlo.value=h.nl;}}
  }
  // USCS (si el símbolo guardado no está en la lista, se agrega para no perderlo)
  sv(`e${n}-us`,h.us);
  const usSel=document.getElementById(`e${n}-us`);
  if(usSel&&h.us&&usSel.value!==h.us){usSel.add(new Option(h.us,h.us,true,true));}
  // Chips
  ['gq','ol','di','rs','pl','fo','hu','co','cn','st','ce','or','mo','ma'].forEach(k=>{
    if(h[k])selChip(`${k}-${n}`,h[k]);
  });
  selChip('cP-'+n,h.cP);selChip('cS-'+n,h.cS);
  // Muestras
  (h.ms||[]).forEach(m=>{addMData(n,m);});
  updC(n);
}
function delE(n){const e=document.getElementById(`est-${n}`);if(e){e.remove();valCotas();}}
function togNL(n){const s=document.getElementById(`e${n}-nl`),i=document.getElementById(`e${n}-nlo`);i.style.display=s.value==='__o__'?'block':'none';}

// ── MUESTRAS ──
// Nota v6: el ensayo NO se autocompleta; se escribe solo si se designa en terreno.
const TIPOS_M=['Saco','MIG','MIM','MIP'];
function addM(n,t){
  const ini=num(document.getElementById(`e${n}-i`).value)||0,fin=num(document.getElementById(`e${n}-f`).value)||0;
  addMData(n,{cant:1,t,co:ini<fin?((ini+fin)/2).toFixed(2):'',e:''});
}
function addMData(n,m){
  const cont=document.getElementById(`ms-${n}`);if(!cont)return;
  // Datos antiguos: el autollenado de versiones anteriores escribía el ensayo en la cota. Si no es número, se vacía y se marca.
  const coTxt=String(m.co??'').trim(), coNum=/^-?\d+([.,]\d+)?\s*m?$/i.test(coTxt), coMal=coTxt!==''&&!coNum;
  const d=document.createElement('div');d.className='mu';d.dataset.t=m.t||'';
  d.innerHTML=`<div class="mu1"><b></b><button type="button" class="paso" aria-label="Quitar una" onclick="pasoM(this,-1)">−</button><output class="mcant"></output><button type="button" class="paso" aria-label="Agregar una" onclick="pasoM(this,1)">+</button><button type="button" class="bdel" aria-label="Eliminar muestra" onclick="this.closest('.mu').remove()">×</button></div>
  <div class="mu2"><div><label>Cota (m)</label><input class="mco" type="text" inputmode="decimal" placeholder="Falta" oninput="fmtDecLive(this)" onblur="vCM(this);fmtDec(this)"></div><div><label>Ensayo</label><input class="mens" type="text" placeholder="Opcional"></div></div>`;
  cont.appendChild(d);
  d.querySelector('.mcant').value=Math.max(1,parseInt(m.cant)||1);
  const co=d.querySelector('.mco');co.value=coNum?coTxt.replace(/\s*m$/i,'').replace(',','.'):'';
  d.querySelector('.mens').value=m.e||'';
  pasoM(d.querySelector('.paso'),0);
  if(coMal){
    co.classList.add('ce');co.placeholder='Corregir';co.title=`Cota inválida en versión anterior: «${coTxt}». Ingrese la cota.`;
    setTimeout(()=>showErr('⚠ Hay muestras con la cota mal guardada en una versión anterior (marcadas en rojo). Ingresa la cota correcta y guarda.'),300);
  }
}
// Suma o resta una unidad y actualiza el nombre: "Saco" / "Sacos"
function pasoM(b,paso){
  const d=b.closest('.mu'),o=d.querySelector('.mcant'),c=Math.max(1,Math.min(20,parseInt(o.value)+paso));
  o.value=c;
  d.querySelector('b').textContent=d.dataset.t?txtMuestra(c,d.dataset.t).replace(/^\d+ /,''):'Sin tipo';
  d.querySelector('.paso').disabled=c<=1;
}
// Muestras escritas en la tarjeta de un horizonte: [{cant,t,co,e}]
const leerM=id=>[...document.querySelectorAll(`#ms-${id} .mu`)].map(d=>({cant:d.querySelector('.mcant').value,t:d.dataset.t,co:d.querySelector('.mco').value,e:d.querySelector('.mens').value}));
// Resumen: "2 Sacos · 1 MIG"
function resumenM(ms){
  const t={};ms.forEach(m=>{const k=m.t||'sin tipo';t[k]=(t[k]||0)+(parseInt(m.cant)||1);});
  return Object.entries(t).map(([k,c])=>txtMuestra(c,k)).join(' · ');
}
function vCM(inp){
  // Límites actuales del horizonte (pueden haber cambiado después de agregar la muestra)
  const id=inp.closest('.ec').dataset.id,ini=num(document.getElementById(`e${id}-i`).value)||0,fin=num(document.getElementById(`e${id}-f`).value);
  const v=num(inp.value);if(isNaN(v)||isNaN(fin))return;
  // Buscar o crear mensaje de error inline junto al input
  let msg=inp.parentElement.querySelector('.vcm-err');
  if(!msg){msg=document.createElement('div');msg.className='vcm-err';msg.style.cssText='color:#c62828;font-size:12px;margin-top:3px;font-weight:600';inp.parentElement.appendChild(msg);}
  if(v<ini||v>fin){
    inp.classList.add('ce');
    msg.textContent=`Cota entre ${ini.toFixed(2)} y ${fin.toFixed(2)} m`;
    msg.style.display='block';
    // Scroll suave hacia el mensaje (visible aunque el teclado esté abierto)
    setTimeout(()=>inp.scrollIntoView({behavior:'smooth',block:'center'}),100);
  } else {
    inp.classList.remove('ce');
    msg.style.display='none';
    msg.textContent='';
  }
}

// ── VALIDACIÓN ID CALICATA ──
function validarID(cid){
  return /^[A-Za-z]+[-]?\d+$/.test(cid)||/^[A-Za-z]+\d+$/.test(cid);
}


// ── FORMULARIO COMPLETO DE CALICATA (lo usan la app de terreno y el panel) ──
// Requiere en la página los mismos campos: c-id, c-ot, c-fec, c-pt, chips-met/otro-met, c-nf, c-nfobs,
// c-lat, c-lng, c-acc, c-utme, c-utmn, c-zona, c-obs, contenedor #ec y #vc.
function cargarFormularioCalicata(cal){
  const sv=(id,v)=>{const e=document.getElementById(id);if(e)e.value=v??'';};
  sv('c-id',cal.id);sv('c-ot',cal.ot);sv('c-fec',cal.fec);sv('c-pt',cal.pt);
  sv('c-nf',cal.nf);sv('c-nfobs',cal.nfobs);sv('c-lat',cal.lat);sv('c-lng',cal.lng);
  sv('c-utme',cal.utme);sv('c-utmn',cal.utmn);sv('c-zona',cal.zona);sv('c-obs',cal.obs);sv('c-acc',cal.acc);
  // Chips met
  document.querySelectorAll('#chips-met .chip').forEach(c=>c.classList.remove('selected'));
  const om=document.getElementById('otro-met');if(om){om.style.display='none';om.value='';}
  if(cal.met){
    const ch=[...document.querySelectorAll('#chips-met .chip:not(.otro-chip)')].find(c=>c.textContent===cal.met);
    if(ch)ch.classList.add('selected');
    else{togO('met');if(om)om.value=cal.met;}
  }
  // Cargar horizontes
  document.getElementById('ec').innerHTML=''; eN=0;
  (cal.hs||[]).forEach(h=>addE(h));
  valCotas();
}
// Lee y valida el formulario. Devuelve {error:'mensaje'} o {cal:{...}}
// Con borrador=true devuelve lo escrito tal como está, sin validar.
function leerCalicataFormulario(uid,fotos,borrador){
  const cid=document.getElementById('c-id').value.trim();
  const cards=document.querySelectorAll('.ec');
  if(!borrador){const error=validarFormulario(cid,cards);if(error)return{error};}
  const hs=[];
  cards.forEach((card,i)=>{
    const id=card.dataset.id;
    const nlS=document.getElementById(`e${id}-nl`)?.value||'',nlO=document.getElementById(`e${id}-nlo`)?.value||'';
    const nl=nlS==='__o__'?nlO:nlS;
    const tipChip=document.querySelector(`#chips-tip-${id} .chip.selected`);
    const esVeg=tipChip&&tipChip.textContent.includes('vegetal');
    const ms=leerM(id);
    hs.push({
      n:i+1,ini:document.getElementById(`e${id}-i`)?.value||'',fin:document.getElementById(`e${id}-f`)?.value||'',
      pBol:esVeg?'':document.getElementById(`e${id}-pBol`)?.value||'',
      tBol:esVeg?'':document.getElementById(`e${id}-tBol`)?.value||'',
      pG:esVeg?'':document.getElementById(`e${id}-pG`)?.value||'',
      pA:esVeg?'':document.getElementById(`e${id}-pA`)?.value||'',
      pF:esVeg?'':document.getElementById(`e${id}-pF`)?.value||'',
      tP:document.getElementById(`e${id}-tP`)?.value||'',
      tPr:document.getElementById(`e${id}-tPr`)?.value||'',
      gq:gChip('gq-'+id),us:document.getElementById(`e${id}-us`)?.value||'',
      ns:document.getElementById(`e${id}-ns`)?.value||'',nl,
      cP:gChip('cP-'+id),cS:gChip('cS-'+id),ma:gChip('ma-'+id),
      ol:gChip('ol-'+id),di:gChip('di-'+id),rs:gChip('rs-'+id),
      pl:gChip('pl-'+id),fo:gChip('fo-'+id),hu:gChip('hu-'+id),
      co:gChip('co-'+id),cn:gChip('cn-'+id),st:gChip('st-'+id),
      ce:gChip('ce-'+id),or:gChip('or-'+id),mo:gChip('mo-'+id),
      ms,obs:document.getElementById(`e${id}-obs`)?.value||'',
      obsVeg:document.getElementById(`e${id}-obs-veg`)?.value||''
    });
  });
  const g=id=>document.getElementById(id)?.value||'';
  const cal={id:cid,uid,ot:g('c-ot'),fec:g('c-fec'),pt:g('c-pt'),met:gChip('met'),nf:g('c-nf'),nfobs:g('c-nfobs'),lat:g('c-lat'),lng:g('c-lng'),acc:g('c-acc'),utme:g('c-utme'),utmn:g('c-utmn'),zona:g('c-zona'),obs:g('c-obs'),hs,fotos:fotos||[]};
  return{cal};
}
// Devuelve el primer error del formulario, o '' si está correcto
function validarFormulario(cid,cards){
  if(!cid)return '⚠ Ingresa N° de calicata';
  // Validar formato ID: letra(s) + número, con o sin guión
  if(!validarID(cid))return '⚠ Formato inválido — usa letras+número (ej: C-1, CAL-3)';
  if(!cards.length)return '⚠ Agrega al menos un horizonte';
  // Validar graduación
  let gE=false;
  cards.forEach(card=>{
    const id=card.dataset.id,us=document.getElementById(`e${id}-us`)?.value||'';
    if(us==='COB-VEG')return;
    const pG=parseFloat(document.getElementById(`e${id}-pG`)?.value)||0;
    const pA=parseFloat(document.getElementById(`e${id}-pA`)?.value)||0;
    const pF=parseFloat(document.getElementById(`e${id}-pF`)?.value)||0;
    if(pG+pA+pF>0&&Math.abs(pG+pA+pF-100)>0.5)gE=true;
  });
  if(gE)return '⚠ Corrige graduación — gravas + arenas + finos debe sumar 100%';
  // Cotas completas y seguidas, y muestras con cota dentro de su horizonte
  for(let i=0;i<cards.length;i++){
    const id=cards[i].dataset.id;
    if(isNaN(num(document.getElementById(`e${id}-i`).value))||isNaN(num(document.getElementById(`e${id}-f`).value)))return `⚠ Completa "desde" y "hasta" en H-${i+1}`;
  }
  const eC=erroresCotas();if(eC.length)return '⚠ '+eC[0].msg;
  for(let i=0;i<cards.length;i++){
    const id=cards[i].dataset.id,ini=num(document.getElementById(`e${id}-i`).value),fin=num(document.getElementById(`e${id}-f`).value);
    for(const m of leerM(id)){
      const co=num(m.co);
      if(!m.t)return `⚠ En H-${i+1} hay una muestra sin tipo. Elimínala y agrégala con el botón de su tipo`;
      if(isNaN(co))return `⚠ En H-${i+1} hay una muestra sin cota`;
      if(co<ini||co>fin)return `⚠ En H-${i+1} hay una muestra con cota ${co.toFixed(2)} m, fuera del horizonte`;
    }
  }
  return '';
}
function nuevoUID(){return Date.now().toString(36)+Math.random().toString(36).substr(2,5);}
// Filas para el Sheet (una por horizonte). El Apps Script, al recibir el horizonte 1,
// borra las filas previas de ese CalicataUID y luego agrega las nuevas.
function filasSheet(cal,proyecto,codProy){
  return cal.hs.map(h=>({calicataUID:cal.uid,proyecto,codProy,ot:cal.ot,idCalicata:cal.id,fecha:cal.fec,profTotal:cal.pt,condMeteo:cal.met,nivelFreatico:cal.nf||'',nfObs:cal.nfobs,latitud:cal.lat,longitud:cal.lng,utmE:cal.utme,utmN:cal.utmn,utmZona:cal.zona,nEstrato:h.n,profInicio:h.ini,profFin:h.fin,pctBolones:h.pBol,tmaxBolones:h.tBol,pctGravas:h.pG,pctArenas:h.pA,pctFinos:h.pF,tmaxParticulas:h.tP,tPredominante:h.tPr,graduacion:h.gq,sucs:h.us,nombreSuelo:h.ns||UM[h.us]||'',nombreLocal:h.nl,colorPrincipal:h.cP,colorSecundario:h.cS,manchas:h.ma,olor:h.ol,dilatancia:h.di,resistenciaSeca:h.rs,plasticidad:h.pl,formaParticulas:h.fo,humedad:h.hu,compacidad:h.co,consistencia:h.cn,estructura:h.st,cementacion:h.ce,origen:h.or,materiaOrganica:h.mo,tipoMuestra:h.ms.map(m=>(m.cant&&m.cant!='1'?m.cant+' ':'')+m.t).join(' | '),cotaMuestra:h.ms.map(m=>m.co+'m').join(' | '),ensayo:h.ms.map(m=>m.e).join(' | '),obsEstrato:h.obs,obsGenerales:cal.obs}));
}

// Nivel freático: profundidad en metros, 'No detectado', o vacío si no se registró
const NF_ND='No detectado';
const txtNF=nf=>!nf?'Sin registrar':nf===NF_ND?nf:nf+' m';

// Texto de muestra para el PDF: "1 Saco", "2 Sacos", "1 MIG", "2 MIM"
function txtMuestra(cant,t){
  const n=parseInt(cant)||1;
  const tipo=(n>1&&/^saco$/i.test(String(t).trim()))?'Sacos':t;
  return `${n} ${tipo}`;
}

function bldPDFPages(pr,cal,cont){
  pr=escObj({...pr,cals:[],fotos:[]}); cal=escObj(cal);
  const HPAG=6,hs=cal.hs||[];
  const pages=[];for(let i=0;i<Math.max(1,hs.length);i+=HPAG)pages.push(hs.slice(i,i+HPAG));
  const tms=[];hs.forEach(h=>{(h.ms||[]).forEach(m=>tms.push({h:`H-${h.n}`,co:m.co,mu:txtMuestra(m.cant,m.t),e:m.e}))});tms.sort((a,b)=>parseFloat(a.co)-parseFloat(b.co));
  const V='#76892F',VO='#5A6A1A',VF='#EDF1E0',VC='#C8D4A0';
  const th=t=>`<th style="background:${V};color:white;border:0.5px solid ${VO};padding:2px;font-size:7px;text-align:center">${t}</th>`;
  const td=v=>`<td style="border:0.5px solid #ccc;padding:1.5px 2px;font-size:7px;text-align:center">${v||'—'}</td>`;
  const rl=l=>`<td style="border:0.5px solid #ccc;padding:1.5px 3px;font-size:6.5px;text-align:left;background:${VF};font-weight:bold;color:${VO};width:30mm">${l}</td>`;
  const rs=l=>`<td style="border:0.5px solid #ccc;padding:1.5px 7px;font-size:6.5px;text-align:left;background:#F7F9F0;width:30mm;color:#444">${l}</td>`;
  const sr=l=>`<tr><td colspan="7" style="background:${VC};font-weight:bold;font-size:6.5px;text-align:left;padding:1.5px 3px;color:${VO};border:0.5px solid ${V}">▸ ${l}</td></tr>`;
  const tblE=phz=>{
    const hc=Array.from({length:6},(_,i)=>phz[i]||null);
    const rw=(lbl,fn,isL=true)=>`<tr>${isL?rl(lbl):rs(lbl)}${hc.map(h=>td(h?fn(h):'')).join('')}</tr>`;
    return `<table style="width:100%;border-collapse:collapse"><thead><tr>${th('Parámetro')}${hc.map(h=>th(h?'H-'+h.n:'')).join('')}</tr></thead><tbody>
    ${rw('Desde (m)',h=>h.ini)}${rw('Hasta (m)',h=>h.fin)}${rw('Espesor (m)',h=>h.ini&&h.fin?(parseFloat(h.fin)-parseFloat(h.ini)).toFixed(2):'')}
    ${sr('Granulometría Estimada')}${rw('Bolones % (>3")',h=>h.pBol?h.pBol+'%':'',false)}${rw('Tmáx Bolones',h=>h.tBol,false)}${rw('Tmáx Partículas',h=>h.tP,false)}${rw('T Predominante',h=>h.tPr,false)}${rw('Graduación',h=>h.gq,false)}${rw('Gravas %',h=>h.pG?h.pG+'%':'',false)}${rw('Arenas %',h=>h.pA?h.pA+'%':'',false)}${rw('Finos %',h=>h.pF?h.pF+'%':'',false)}
    ${sr('Clasificación')}${rw('Símbolo USCS',h=>h.us)}${rw('Nombre del Suelo',h=>h.ns||UM[h.us]||'')}${rw('Nombre Local',h=>h.nl)}
    ${sr('Descripción')}${rw('Color Principal',h=>h.cP)}${rw('Color Secundario',h=>h.cS)}${rw('Manchas/Bandas',h=>h.ma)}${rw('Olor',h=>h.ol)}${rw('Dilatancia',h=>h.di)}${rw('Resistencia Seca',h=>h.rs)}${rw('Plasticidad',h=>h.pl)}${rw('Forma Partícula',h=>h.fo)}${rw('Humedad',h=>h.hu)}${rw('Consist./Compac.',h=>h.cn||h.co)}${rw('Estructura',h=>h.st)}${rw('Cementación',h=>h.ce)}${rw('Origen',h=>h.or)}${rw('Materia Orgánica',h=>h.mo)}
    </tbody></table>`;
  };
  const sec=(tit,body)=>`<div style="border:1px solid ${V};margin-bottom:3px"><div style="background:${V};color:white;font-weight:bold;font-size:8.5px;padding:2px 5px;text-transform:uppercase">${tit}</div>${body}</div>`;
  const fFull=(l,v,ex='')=>`<div style="display:flex;border-bottom:0.5px solid #ddd;min-height:12px"><div style="width:46mm;padding:2px 4px;font-weight:bold;color:${VO};font-size:7.5px;border-right:0.5px solid #ddd;background:${VF};display:flex;align-items:center">${l}</div><div style="flex:1;padding:2px 4px;font-size:8px;display:flex;align-items:center">${v}</div>${ex}</div>`;
  const fI=(l,v)=>`<div style="display:flex;border-bottom:0.5px solid #ddd;border-right:0.5px solid #eee;min-height:12px"><div style="width:46mm;padding:2px 4px;font-weight:bold;color:${VO};font-size:7.5px;border-right:0.5px solid #ddd;background:${VF};display:flex;align-items:center">${l}</div><div style="flex:1;padding:2px 4px;font-size:8px;display:flex;align-items:center">${v}</div></div>`;
  const f2=(l1,v1,l2,v2)=>`<div style="display:grid;grid-template-columns:1fr 1fr">${fI(l1,v1)}${fI(l2,v2)}</div>`;
  const fotos=(cal.fotos||[]).map((f,i)=>({f,lbl:FOTO_LABELS[i]||''})).filter(x=>x.f);
  const nP=pages.length+(fotos.length?1:0);   // + hoja Anexo de fotos
  const hdrCont=(pn)=>`<div style="display:flex;border:1.5px solid ${VO};margin-bottom:3px;background:${VF};padding:3px 6px;align-items:center;justify-content:space-between"><img src="${LOGO}" style="height:10mm"><div style="flex:1;padding:0 8px"><div style="font-size:8.5px;font-weight:bold;color:${VO}">${pr.nom} — ${pr.com||''} (${pr.cod})</div><div style="font-size:7.5px;color:#666">Estratigrafía de Suelos — MC Vol.2 Tabla 2.503.202(3) A y B</div></div><div style="display:flex;gap:8px;font-size:7.5px"><div><span style="color:#666">Calicata: </span><b style="color:${VO}">${cal.id}</b></div><div><span style="color:#666">OT: </span><b style="color:${VO}">${pr.ot}</b></div><div><span style="color:#666">Pág: </span><b style="color:${VO}">${pn} de ${nP}</b></div></div></div>`;
  const pie=(pn)=>`<div style="text-align:center;font-size:7px;color:#666;margin-top:4mm;border-top:1px solid ${VC};padding-top:2px">Calle Francia N°188, Temuco. E-mail: contacto@geoc.cl — FM04 v1 — Página ${pn} de ${nP}</div>`;
  const resumenYObs=()=>`<div style="border:1px solid ${V};margin-bottom:3px"><div style="background:${V};color:white;font-weight:bold;font-size:8.5px;padding:2px 5px;text-transform:uppercase">V. Resumen de Muestras</div><table style="width:100%;border-collapse:collapse"><thead><tr>${['Horizonte','Cota (m)','Muestra','Ensayo'].map(t=>`<th style="background:${V};color:white;font-size:7.5px;font-weight:bold;padding:2px 4px;border:0.5px solid ${VO};text-align:center">${t}</th>`).join('')}</tr></thead><tbody>${tms.length?tms.map((m,mi)=>`<tr>${[m.h,m.co,m.mu,m.e].map(v=>`<td style="font-size:7.5px;padding:2px 4px;border:0.5px solid #ccc;text-align:center;background:${mi%2?VF:'white'}">${v||''}</td>`).join('')}</tr>`).join(''):'<tr><td colspan="4" style="text-align:center;font-size:7.5px;padding:4px;color:#888">Sin muestras</td></tr>'}</tbody></table></div>`
    +`<div style="border:1px solid ${V};margin-bottom:3px"><div style="background:${V};color:white;font-weight:bold;font-size:8.5px;padding:2px 5px;text-transform:uppercase">VI. Observaciones Generales</div><div style="padding:3px 5px;font-size:8px;min-height:12mm">${cal.obs||''}</div></div>`;
  const firmas=()=>`<div><div style="display:grid;grid-template-columns:1fr 1fr;gap:15mm;margin-top:3mm">${['Encargado de Muestreo','Recepción GEOC Laboratorio'].map(l=>`<div style="text-align:center"><div style="height:12mm"></div><div style="border-top:1px solid ${VO};margin-bottom:2px"></div><div style="font-size:7.5px;font-weight:bold;color:${VO}">Nombre y Firma</div><div style="font-size:7px;color:#666">${l}</div></div>`).join('')}</div></div>`;
  const nuevas=[];
  pages.forEach((phz,pi)=>{
    const isF=pi===0,isL=pi===pages.length-1;
    const pg=document.createElement('div');pg.className='pp carta';let h='';
    if(isF){
      h+=`<div style="display:flex;border:1.5px solid ${VO};margin-bottom:3px"><div style="width:38mm;border-right:1px solid ${VO};padding:4px 6px;display:flex;align-items:center;justify-content:center"><img src="${LOGO}" style="width:100%;max-width:34mm"></div><div style="flex:1;border-right:1px solid ${VO};padding:4px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font-size:11px;font-weight:bold;text-align:center;text-transform:uppercase;color:${VO}">Estratigrafía de Suelos</div><div style="font-size:7.5px;text-align:center;color:#666;margin-top:2px">Según Manual de Carreteras, Volumen 2, Tabla 2.503.202(3) A y B</div><div style="font-size:7.5px;text-align:center;color:#666">Sistema de Gestión de Calidad GEOC Laboratorio</div></div><div style="width:34mm;padding:4px 5px;background:${VF};display:flex;flex-direction:column;gap:3px;justify-content:center"><div style="display:flex;justify-content:space-between;font-size:7.5px"><span style="color:#666">Código</span><span style="font-weight:bold;color:${VO}">FM04</span></div><div style="display:flex;justify-content:space-between;font-size:7.5px"><span style="color:#666">Versión</span><span style="font-weight:bold;color:${VO}">1</span></div><div style="display:flex;justify-content:space-between;font-size:7.5px"><span style="color:#666">Fecha</span><span style="font-weight:bold;color:${VO}">08-10-2025</span></div><div style="display:flex;justify-content:space-between;font-size:7.5px"><span style="color:#666">Página</span><span style="font-weight:bold;color:${VO}">${pi+1} de ${nP}</span></div></div></div>`;
      h+=sec('I. Antecedentes Generales',fFull('Nombre del Proyecto u Obra',`<b>${pr.nom}</b>`,`<div style="border-left:1px solid ${V};padding:2px 6px;background:${VF};text-align:center;width:22mm;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="font-size:7px;color:#666;font-weight:bold">OT N°</div><div style="font-size:15px;font-weight:bold;color:${VO}">${pr.ot}</div></div>`)+fFull('Dirección del Proyecto u Obra',pr.dir||'')+f2('Área / Comuna',pr.com||'','Código Proyecto',`${pr.ano} – ${pr.cod}`));
      h+=sec('II. Antecedentes del Cliente',f2('Nombre del Cliente',pr.cli||'','Solicitante',pr.sol||'')+f2('Mandante (Propietario)',pr.man||'','Profesional Responsable',pr.pro||'')+fFull('Inspector Técnico en Obra',pr.ins||''));
      h+=sec('III. Identificación de la Muestra',`<div style="display:grid;grid-template-columns:1fr 1fr 1fr">${fI('Calicata N°',`<b>${cal.id}</b>`)}${fI('Fecha de Muestreo',cal.fec||'')}${fI('Prof. Total',`<b>${cal.pt||''} m</b>`)}</div><div style="display:grid;grid-template-columns:2fr 1fr">${fI('Ubicación UTM ('+(cal.zona||'19S')+')',cal.utme?`E: ${parseInt(cal.utme).toLocaleString()} m &nbsp;|&nbsp; N: ${parseInt(cal.utmn).toLocaleString()} m`:'')}${fI('Condición Meteorológica',cal.met||'')}</div><div style="display:grid;grid-template-columns:1fr 2fr">${fI('Prof. Nivel Freático',txtNF(cal.nf))}${fI('Obs. Nivel Freático',cal.nfobs||'')}</div>`);
    }else{
      h+=hdrCont(pi+1);
    }
    const hr=phz.length?`(${phz[0].n}–${phz[phz.length-1].n})`:'';
    h+=`<div style="border:1px solid ${V};margin-bottom:3px"><div style="background:${V};color:white;font-weight:bold;font-size:8.5px;padding:2px 5px;text-transform:uppercase">IV. Descripción Visual de Horizontes ${nP>1?hr:''}</div>${tblE(phz)}</div>`;
    if(isL) h+=resumenYObs();
    h+='<div style="flex:1"></div>';
    if(isL) h+=firmas();
    h+=pie(pi+1);
    pg.innerHTML=`<div class="ppin" style="display:flex;flex-direction:column;flex:1">${h}</div>`;
    cont.appendChild(pg);ajustarHoja(pg);
  });
  // Hoja ANEXO: fotografías de la calicata en tamaño grande
  if(fotos.length){
    const pg=document.createElement('div');pg.className='pp carta';
    const [pri,...resto]=fotos;
    const celda=(x,alto)=>`<div style="border:1px solid ${VC};border-radius:3px;padding:2mm;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0"><img src="${x.f}" style="display:block;max-width:100%;height:${alto}mm;object-fit:contain"><div style="font-size:8px;color:${VO};font-weight:bold;margin-top:1.5mm">${x.lbl}</div></div>`;
    let g=`<div style="border:1px solid ${V};margin-bottom:3px"><div style="background:${V};color:white;font-weight:bold;font-size:8.5px;padding:2px 5px;text-transform:uppercase">Anexo — Fotografías Calicata ${cal.id}</div><div style="padding:3mm;display:flex;flex-direction:column;gap:3mm">`;
    g+=`<div style="display:grid;grid-template-columns:1fr">${celda(pri,resto.length?90:200)}</div>`;
    if(resto.length) g+=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm">${resto.map(x=>celda(x,resto.length>2?56:110)).join('')}</div>`;
    g+='</div></div>';
    pg.innerHTML=`<div class="ppin" style="display:flex;flex-direction:column;flex:1">${hdrCont(nP).replace('Estratigrafía de Suelos —','Anexo fotográfico —')}${g}<div style="flex:1"></div>${pie(nP)}</div>`;
    cont.appendChild(pg);ajustarHoja(pg);
  }
}
// Si el contenido de una hoja supera la carta, se reduce proporcionalmente para que quepa entera (firmas incluidas)
function ajustarHoja(pg){
  const alto=altoHojaMm(pg), lim=279.4, pad=14;   // pad = márgenes superior 8 + inferior 6 mm (no se escalan)
  if(alto>lim+0.3){
    const z=Math.max(0.6,(lim-pad-1.5)/(alto-pad));
    const pin=pg.querySelector('.ppin'); pin.style.zoom=z; pin.style.flex='0 0 auto';   // sin estirar: con zoom el contenido ya ocupa la hoja completa
  }
}
// Mide el alto real (mm) de una hoja fuera de pantalla
function altoHojaMm(pg){
  const host=document.createElement('div');
  host.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden';
  const cl=pg.cloneNode(true);
  cl.style.cssText='display:flex;flex-direction:column;width:215.9mm;padding:8mm 8mm 6mm 8mm;box-sizing:border-box;background:#fff';   // mismas medidas que #pdfct .pp
  host.appendChild(cl);document.body.appendChild(host);
  const pin=cl.querySelector('.ppin'); if(pin)pin.style.zoom='';
  const mm=cl.scrollHeight/(96/25.4);
  host.remove();return mm;
}

