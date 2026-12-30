/* Entrada al panel: pide la llave, trae el panel desde el espacio privado y guarda los cambios ahí. */
(()=>{
const API='https://api.github.com/repos/MarianJoones/',DATOS=API+'repers-panel-datos/contents/',EQUIPO=API+'planificacion-repers/contents/',LL='repers-llave',BASE='repers-base',FB='repers-fotos-base',TOPE=95e6;
const $=i=>document.getElementById(i),lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},pone=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const PREVIA=new URLSearchParams(location.search).has('visita'),igual=(a,b)=>a===b||JSON.stringify(orden(a))===JSON.stringify(orden(b));
function orden(x){return Array.isArray(x)?x.map(orden):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,orden(x[k])])):x===undefined?null:x}
let llave=localStorage.getItem(LL)||'';
class Falla extends Error{constructor(c,m){super(m||'Error '+c);this.c=c}}
async function pide(u,o={}){let r;try{r=await fetch(u,{cache:'no-store',...o,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+llave,'X-GitHub-Api-Version':'2022-11-28',...o.headers}})}catch{throw new Falla(0,'Sin conexión')}
  if(!r.ok&&r.status!==304)throw new Falla(r.status);return r}
const crudo=u=>pide(u,{headers:{Accept:'application/vnd.github.raw+json'}});
const aB64=async b=>{const s=await new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=x;f.readAsDataURL(b)});return s.slice(s.indexOf(',')+1)};
const deB64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const manda=(u,b64,msg,sha)=>pide(u,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:msg,content:b64,...(sha?{sha}:{})})}).then(r=>r.json());

/* Une lo de este aparato con lo guardado: gana lo que cambió; si cambiaron los dos, gana este aparato */
const une3=(b,l,r)=>igual(l,b)?r:igual(r,b)?l:l;
function une(B,L,R){const M={};for(const id of new Set([...Object.keys(R),...Object.keys(L)])){const b=B[id],l=L[id],r=R[id];let m;
  if(l&&r&&typeof l==='object'&&typeof r==='object'){m={};for(const k of new Set([...Object.keys(r),...Object.keys(l)])){const v=une3(b?.[k],l[k],r[k]);if(v!==undefined)m[k]=v}}else m=une3(b,l,r);
  if(m!==undefined)M[id]=m}return M}

/* Estado del guardado, a la vista */
let bar=null;const dice=(t,mal)=>{if(bar){bar.t.textContent=t;bar.t.classList.toggle('mal',!!mal)}};
/* Lo último que ESTA pestaña vio guardado. No se comparte: si otra pestaña está más al día, esta no la pisa */
let base={},baseF={};
let R=null,etE='',etF='',est=null,shaE='',arch=[],codigo=null,corre=false,otra=false,tim=0,espera=2500;
async function traeEstado(){const r=await pide(DATOS+'estado.json',etE?{headers:{'If-None-Match':etE}}:{});if(r.status===304)return false;const j=await r.json();
  const t=j.content?deB64(j.content):j.size?await(await crudo(DATOS+'estado.json?b='+j.sha)).text():'{}';est={cambios:{},...JSON.parse(t)};shaE=j.sha;etE=r.headers.get('etag')||'';return true}
async function traeLista(){try{const r=await pide(DATOS+'fotos',etF?{headers:{'If-None-Match':etF}}:{});if(r.status===304)return;arch=(await r.json()).map(a=>{const[id,k,t]=a.name.split('~');return{id,k,t:(t||'').replace('_','/'),n:a.name,s:a.size,sha:a.sha}}).filter(a=>a.t);etF=r.headers.get('etag')||''}catch(e){if(e.c!==404)throw e;arch=[]}}
const nom=f=>[f.id,f.k,f.b.type.replace('/','_')].map(encodeURIComponent).join('~'),mide=f=>f.lejos||f.b.size;
const ocupa=()=>{const a=document.activeElement;return $('dlg')?.open||!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='range')};
async function guardaEstado(msg){const txt=JSON.stringify(est,null,1),j=await manda(DATOS+'estado.json',await aB64(new Blob([txt])),msg,shaE);shaE=j.content.sha;etE=''}
async function textos(){for(let i=0;i<4;i++){const nuevo=await traeEstado(),foto=JSON.parse(JSON.stringify(R.C())),b=base;
    if(!nuevo&&igual(foto,b))return;const m=une(b,foto,est.cambios),trae=!igual(m,foto);
    if(!igual(m,est.cambios)){dice('Guardando…');est.cambios=m;try{await guardaEstado('Cambios del panel')}catch(e){if((e.c===409||e.c===422)&&i<3){etE='';continue}etE='';throw e}}
    if(trae&&ocupa()){etE='';otra=true;return}
    base=JSON.parse(JSON.stringify(m));pone(BASE,base);if(trae){const av=est.aviso,visto=localStorage.getItem('repers-aviso'),antes=foto;R.recibe(une(foto,JSON.parse(JSON.stringify(R.C())),m));
      if(av&&av.k!==visto)R.avisa('Desde el chat: '+av.t,()=>{R.recibe(JSON.parse(JSON.stringify(antes)),true);programa(300)})}
    if(est.aviso)localStorage.setItem('repers-aviso',est.aviso.k);return}}
const grandes=new Set();
async function imagenes(){await traeLista();const b=baseF,L=new Map(R.fotos().map(f=>[f.k,f])),A=new Map(arch.map(a=>[a.k,a])),baja=[];let pinta=false;
  for(const[k,f]of L){const a=A.get(k),s=mide(f);if(a&&a.s===s){b[k]=s;continue}if(grandes.has(k)||f.lejos&&!a&&b[k]===undefined)continue;
    if(a&&b[k]===s){baja.push(a);continue}
    if(!a&&b[k]===s){await R.quita(k);delete b[k];pone(FB,b);pinta=true;continue}
    if(f.lejos)continue;
    if(s>TOPE){grandes.add(k);R.avisa('Ese video pesa demasiado para guardarlo en línea. Queda solo en este aparato.');continue}
    dice('Subiendo '+(f.b.type.startsWith('video/')?'un video':'una imagen')+'…');
    try{await manda(DATOS+'fotos/'+encodeURIComponent(nom(f)),await aB64(f.b),'Archivo del panel',a?.sha);b[k]=s;pone(FB,b);etF=''}catch(e){if([413,422].includes(e.c)&&s>2e7){grandes.add(k);R.avisa('GitHub no aceptó un video por su tamaño. Queda solo en este aparato.')}else throw e}}
  for(const[k,a]of A)if(!L.has(k)){if(b[k]===a.s){await pide(DATOS+'fotos/'+encodeURIComponent(a.n),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Archivo quitado',sha:a.sha})});delete b[k];pone(FB,b);etF=''}else baja.push(a)}
  while(baja.length)await Promise.all(baja.splice(0,4).map(async a=>{const v=a.t.startsWith('video/');await R.pone(v?{k:a.k,id:a.id,b:new Blob([],{type:a.t}),lejos:a.s}:{k:a.k,id:a.id,b:new Blob([await(await crudo(DATOS+'fotos/'+encodeURIComponent(a.n))).arrayBuffer()],{type:a.t})});b[a.k]=a.s;pone(FB,b);pinta=true}));
  if(pinta&&!ocupa())R.pinta()}
async function sinc(){if(!R||PREVIA)return;if(corre){otra=true;return}corre=true;otra=false;clearTimeout(tim);
  try{await textos();await imagenes();espera=2500;dice(otra?'Guardando…':'Guardado');avisoEquipo();
    if(codigo===null)codigo=est?.codigo||'';else if((est?.codigo||'')!==codigo&&!ocupa()&&!otra)return location.reload()}
  catch(e){if(e.c===401){dice('Tu llave venció',1);puerta('Tu llave venció o ya no sirve. Crea una nueva y pégala aquí. Tus cambios siguen en este aparato.')}
    else{dice(e.c===0?'Sin internet: se guarda al volver':e.c===403?'Tu llave no puede guardar':'No se pudo guardar. Reintentando…',1);if(e.c===403)R.avisa('A tu llave le falta el permiso «Contents: Read and write».');espera=Math.min(espera*2,60000);console.warn(e)}programa(espera);return}
  finally{corre=false}
  if(otra)programa(espera)}
function programa(ms){clearTimeout(tim);tim=setTimeout(sinc,ms)}

/* Lo que ve el equipo */
const suma=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('');
const huella=()=>suma(JSON.stringify(orden(R.publico()))+R.fotos().map(f=>f.k+mide(f)).sort());
let publicando=false;addEventListener('beforeunload',e=>{if(publicando)e.preventDefault()});
async function avisoEquipo(){if(!bar||!est||publicando)return;const p=est.publicado?est.publicado!==await huella():Object.keys(R.C()).length>0||R.fotos().length>0;bar.b.textContent=p?'Mostrar cambios al equipo':'El equipo está al día';bar.b.disabled=!p}
const EXT={'video/mp4':'mp4','video/quicktime':'mov','video/webm':'webm'};
/* Los videos que subió Marión viajan a la página del equipo como video/p-… ; los que quitó, se quitan */
async function llevaVideos(){const l=(await(await pide(EQUIPO+'video')).json()),ya=new Map(l.map(a=>[a.name,a])),va={},no=[],usa=new Set(),C=R.publico().contenido,L=C.map(v=>[v,R.suVid(v.id)]).filter(x=>x[1]);let i=0;
  for(const[v,f]of L){i++;const n='p-'+f.k.replace(/[^\w-]/g,'')+'.'+(EXT[f.b.type]||'mp4'),a=ya.get(n);usa.add(n);
    if(a&&a.size===mide(f)){va[v.id]='video/'+n;continue}
    dice(`Llevando video ${i} de ${L.length} al equipo…`);
    if(mide(f)>TOPE){no.push(v.titulo);continue}
    try{const x=f.lejos?await window.NUBE.baja(f):f;await manda(EQUIPO+'video/'+n,await aB64(x.b),'Video desde el panel',a?.sha);va[v.id]='video/'+n}catch(e){if([413,422].includes(e.c))no.push(v.titulo);else throw e}}
  return{va,no,sobran:l.filter(a=>a.name.startsWith('p-')&&!usa.has(a.name))}}
async function publica(){if(publicando)return;publicando=true;bar.b.disabled=true;bar.b.textContent='Publicando…';try{await sinc();const hu=await huella(),{va,no,sobran}=await llevaVideos(),s=await R.sacaPublico(va),l=await(await pide(EQUIPO)).json();
    await manda(EQUIPO+'datos.js',await aB64(new Blob([s])),'Planificación actualizada desde el panel',l.find(a=>a.name==='datos.js')?.sha);
    for(const a of sobran)await pide(EQUIPO+'video/'+a.name,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Video quitado desde el panel',sha:a.sha})});
    for(let i=0;i<3;i++){etE='';await traeEstado();est.publicado=hu;try{await guardaEstado('Publicado para el equipo');break}catch(e){if(e.c!==409&&e.c!==422)throw e}}
    dice('Guardado');R.avisa(no.length?'Publicado, menos el video de «'+no.join('», «')+'»: pesa demasiado. Pon su enlace en la ficha.':'Listo. El equipo lo ve en un par de minutos.')}
  catch(e){console.warn(e);R.avisa(e.c===404||e.c===403?'Tu llave no tiene permiso sobre «planificacion-repers».':'No se pudo publicar. Inténtalo de nuevo.')}publicando=false;avisoEquipo()}

/* Puerta */
function puerta(msg){let p=$('puerta');if(p){p.querySelector('.err').textContent=msg||'';return}
  p=document.createElement('div');p.id='puerta';p.innerHTML='<form><img src="img/logo.jpg" alt=""><h1>Mi panel</h1><p>Pega tu llave para entrar. Se pide una sola vez en cada aparato.</p><input name="username" autocomplete="username" value="Panel Repers" hidden><label for="llave">Tu llave</label><input id="llave" class="campo" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required><p class="err" role="alert"></p><button class="b a" type="submit">Entrar</button><p class="chico">¿Buscabas la planificación del equipo? <a href="../planificacion-repers/">Está aquí</a>.</p></form>';
  p.querySelector('.err').textContent=msg||'';document.body.append(p);const i=$('llave');i.focus();
  p.firstChild.onsubmit=async e=>{e.preventDefault();const b=p.querySelector('button'),er=p.querySelector('.err');llave=i.value.trim();if(!llave)return;b.disabled=true;b.textContent='Abriendo…';er.textContent='';
    try{if(!R)await abre();else await pide(DATOS+'estado.json');localStorage.setItem(LL,llave);p.remove();programa(100)}catch(x){console.warn(x);er.textContent=x.c===401?'Esa llave no sirve. Revisa que la copiaste completa.':x.c===403||x.c===404?'La llave no tiene permiso para abrir «repers-panel-datos».':x.c===0?'No hay conexión a internet.':'No se pudo abrir. Inténtalo de nuevo.'}b.disabled=false;b.textContent='Entrar'}}
async function sale(){if(!confirm('¿Salir en este aparato? Para volver vas a necesitar tu llave.'))return;await sinc();
  if(!igual(R.C(),base)||R.fotos().some(f=>!f.lejos&&baseF[f.k]!==f.b.size))if(!confirm('Hay cambios que todavía no se guardan en línea y se perderían. ¿Salir igual?'))return;
  R=null;for(const k of[LL,BASE,FB,'repers-plan','repers-claude','repers-aviso'])localStorage.removeItem(k);await R0.vacia();location.replace(location.pathname)}
let R0=null;

/* Abrir */
async function abre(){const[c,j]=await Promise.all(['cuerpo.html','panel.js'].map(async f=>(await crudo(DATOS+f)).text()));
  const caja=document.createElement('div');caja.innerHTML=c;document.body.prepend(...caja.childNodes);
  window.NUBE={cambio:()=>{if(!R)return;pone(BASE,base);pone(FB,baseF);dice('Guardando…');programa(espera)},publica,img:{},baja:async f=>{let a=arch.find(a=>a.k===f.k);if(!a){etF='';await traeLista();a=arch.find(a=>a.k===f.k)}if(!a)throw new Falla(404);const x={k:f.k,id:f.id,b:new Blob([await(await crudo(DATOS+'fotos/'+encodeURIComponent(a.n))).arrayBuffer()],{type:a.t})};await R0.pone(x);return x}};
  const u=URL.createObjectURL(new Blob([j],{type:'text/javascript'}));
  base=lee(BASE,{});baseF=lee(FB,{});
  await new Promise((ok,mal)=>{window.addEventListener('repers-listo',ok,{once:true});const s=document.createElement('script');s.src=u;s.onerror=mal;document.body.append(s)});URL.revokeObjectURL(u);
  crudo(DATOS+'privadas.json').then(r=>r.json()).then(x=>{Object.assign(window.NUBE.img,x);if(window.repers&&!ocupa())window.repers.pinta()}).catch(console.warn);
  if(PREVIA)return;R=R0=window.repers;
  const d=document.createElement('div');d.id='nube';d.innerHTML='<div class="w"><span><b>Mi panel</b> <i role="status">Conectando…</i></span><button type="button" class="b c" disabled>El equipo está al día</button></div>';document.body.prepend(d);bar={t:d.querySelector('i'),b:d.querySelector('button')};bar.b.onclick=publica;$('saleB').onclick=sale;
  document.addEventListener('visibilitychange',()=>sinc());addEventListener('online',()=>sinc());setInterval(()=>{if(!document.hidden)sinc()},15000)}
if(llave)abre().then(()=>{$('carga').remove();sinc()}).catch(e=>{$('carga').remove();if(e.c===0){const m=document.createElement('p');m.id='carga';m.textContent='No hay internet. Vuelve a cargar la página cuando tengas conexión.';document.body.append(m)}else{console.warn(e);puerta(e.c===401?'Tu llave venció o ya no sirve. Crea una nueva y pégala aquí.':'No se pudo abrir tu panel. Prueba de nuevo.')}});
else{$('carga').remove();puerta()}
})();
