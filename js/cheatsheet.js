// cheatsheet.js: Cheatsheet, Tastenprofil-Auswahl, Bild-Export, alte Teilen-Links
// Cheatsheet: Kurzübersicht eines Builds (nur Eckdaten) + Link für Gildenmitglieder (nur mit Login, update-26) + Bild-Export
Object.assign(I18N_DE,{"Details":"Details","Cheatsheet":"Cheatsheet","Download image":"Bild herunterladen","Copy image":"Bild kopieren","Image copied. Paste it in Discord with Ctrl+V.":"Bild kopiert. In Discord mit Strg+V einfügen.","Creating image …":"Bild wird erstellt …","Image could not be created: ":"Bild konnte nicht erstellt werden: ","Print":"Drucken","Link not valid":"Link ungültig","This share link does not exist or was revoked by the author.":"Diesen Teilen-Link gibt es nicht oder der Autor hat ihn widerrufen.","Loading …":"Lädt …","Keys: default bindings":"Tasten: Standardbelegung","Keys: own bindings":"Tasten: eigene Belegung","Keys:":"Tasten:","Only changes this view, not your active profile":"Ändert nur diese Ansicht, nicht dein aktives Profil","Good":"Gut","All builds":"Alle Builds","Planner":"Planer"});
// Kompakter Rotationsschritt: Skill-Icon (Waffe/Mystic) + Taste, Name klein
function csStep(x,c){const {a,h,c:cd,e}=step(x);const sl=slots(a)[0];const ic=(c&&(c.sk||c.i))||"";
 return `<span class="cs-s${ic?"":" ni"}${e?" e":""}" title="${esc(stepNm(x)+(c&&c.t?" – "+c.t:"")+(h?" ("+T("hold")+")":""))}">${ic?`<span class="cs-si">${ic}</span>`:""}<span class="cs-k">${sl?inputIcon(sl.in,false):'<kbd class="kc none">?</kbd>'}${h?`<span class="cs-h">${holdSvg}</span>`:""}</span><small>${cd?`<span class="cdm">${cdSvg}</span>`:""}${esc(/^mystic_/.test(a)&&c&&c.t?c.t:stepNm(x))}</small></span>`}
function csRot(r,b){const F=onlySteps(r.s),cx=stepCtx(F,b),S=secs(r.s),M=multi(S);let o=0;
 return `<div class="cs-r">${b.rot.length>1||r.name?`<b class="cs-rn">${esc(r.name||T("Rotation name"))}${rlvB(r)}</b>`:""}${S.map((k,ki)=>{const off=o;o+=k.s.length;if(!k.s.length)return "";
  return `<div class="cs-sec${k.loop?" loop":""}${M?"":" nl"}">${M?`<span class="cs-sl">${esc(k.n||T("Section {0}",ki+1))}${k.loop?" ↻":""}</span>`:""}<div class="cs-ss">${rng(off,k.s.length).map(i=>csStep(F[i],cx[i])).join('<i class="cs-ar">›</i>')}</div></div>`}).join("")}</div>`}
function csHtml(b){
 const ws=b.waffen.filter(Boolean),pf=String(bPaths(b)[0]||"").split(" - ")[0];
 const tile=(k,x,ex)=>`<div class="cs-t${k==="iw"&&rarOf(x.name)?" r-"+rarOf(x.name)[0]:""}"><span class="cs-ti">${ico(k+":"+x.name)||'<span class="cs-ph"></span>'}</span><span class="cs-tn">${esc(GT(x.name))}${ex||""}</span></div>`;
 const iw=b.iw.filter(x=>x&&x.name),ms=b.ms.filter(x=>x&&x.name),st=b.stats,rots=b.rot.filter(r=>onlySteps(r.s).length);
 const setR=x=>`<div class="cs-set">${ico("set:"+x.name)}<span class="cs-sn">${esc(GT(x.name))}</span><span class="badge set">${T(x.teile==2?"2-pc":"4-pc")}</span></div>`;
 const sCol=(sd,att,ic)=>{const l=b.sets.filter(x=>x&&x.name&&(SETCAT[x.name]==="Armor"?"a":"w")===sd);return l.length||att?`<div class="cs-sc"><div>${l.map(setR).join("")}</div>${att?`<div class="cs-att"><span class="meta">Attunement</span><span>${ic}${esc(GT(att))}</span></div>`:""}</div>`:""};
 const sets=sCol("w",b.roll.waffe,GICO.wa)+sCol("a",b.roll.ruestung,GICO.ruestung);
 const bp=st.werte.map(t=>`<span class="cs-bp"><span>${esc(GT(t.n))}</span>${zielTxt(t)}</span>`).join("");
 const af=(st.affixe||[]).length?st.affixe:ausrAffixe(b.ausr);
 const afMx=Math.max(1,...af.map(t=>t.x)),afSm=af.reduce((s,t)=>s+t.x,0);
 const pr=af.length?`<div class="cs-gd"><div class="cs-ah"><span>${T("Affixes")}</span><span class="meta">${T("{0} total",afSm)}</span></div><div class="cs-al">${af.map(t=>`<div class="cs-ai" style="--p:${Math.round(t.x/afMx*100)}%"><b class="cs-an">${t.x}×</b><span class="cs-am">${esc(GT(t.n))}</span></div>`).join("")}</div></div>`:false?`<div class="cs-gd"><span class="meta">${T("Good")}:</span> ${st.liste.map(v=>`<span class="cs-gi">${esc(GT(v))}</span>`).join(", ")}</div>`:"";
 const no=false?`<div class="cs-no"><span class="meta">${T("Avoid")}:</span> ${st.nicht.map(v=>esc(GT(v))).join(", ")}</div>`:"";
 return `<article class="cs" style="--pc:${PCOL[pf]||"#6a6a6a"}">
 <div class="cs-hd"><div class="cs-hl"><div class="cs-path">${pathsB(bPaths(b),1)}</div><h2 class="cs-ttl">${esc(b.titel)}</h2><div class="cs-meta">${b.autor?esc(T("by {0}",b.autor))+" · ":""}Patch ${esc(b.patch)}</div></div>
 <div class="cs-ws">${ws.map(w=>`<div class="cs-w">${maI(w,"mab")||wSvg(wTyp(w))}<span><b>${esc(GT(w))}</b><small>${esc(GT(wTyp(w)))}</small></span></div>`).join("")}</div></div>
 <div class="cs-g">
  <section class="cs-b"><h4>Gear-Sets</h4>${sets?`<div class="cs-sets">${sets}</div>`:'<span class="meta">–</span>'}</section>
  <section class="cs-b"><h4>Stats</h4>${bp?`<div class="cs-bps">${bp}</div>`:""}${pr}${no}${!bp&&!pr&&!no?'<span class="meta">–</span>':""}</section>
  <section class="cs-b"><h4>Inner Ways</h4><div class="cs-tl">${iw.map(x=>tile("iw",x,tierB(x.tier))).join("")||'<span class="meta">–</span>'}</div></section>
  <section class="cs-b"><h4>Mystic Skills</h4><div class="cs-tl">${ms.map(x=>tile("ms",x,enlB(x.name,x.en))).join("")||'<span class="meta">–</span>'}</div></section>
 </div>
 ${rots.length?`<section class="cs-b cs-rot"><h4>${T("Rotations")}</h4>${rots.map(r=>csRot(r,b)).join("")}</section>`:""}
 <div class="cs-ft"><span><span class="seal">风</span> Moonflower Builds · Where Winds Meet</span>${rots.length?csKeys():"<span></span>"}</div></article>`}
// Tastenprofil nur für die Cheatsheet-Ansicht (ändert das aktive Profil nicht): "kb:std" | "kb:<id>" | "pad:<id>"; null = aktives Profil
let csKP=null;
let csDev=null;
const csKPcur=()=>(csDev||KP.dev)==="pad"?"pad:"+curG().id:"kb:"+curP().id;
const csKPok=v=>v==="kb:std"||(v?.startsWith("kb:")&&KP.profile.some(p=>"kb:"+p.id===v))||(v?.startsWith("pad:")&&KP.pad.profile.some(p=>"pad:"+p.id===v));
const csKPv=()=>csKPok(csKP)?csKP:csKPcur();
const csKPname=v=>v==="kb:std"?T("Game default bindings"):v.startsWith("pad:")?(KP.pad.profile.find(p=>"pad:"+p.id===v)?.name||T("Profile"))+" (Controller)":KP.profile.find(p=>"kb:"+p.id===v)?.name||T("Profile");
// Rendert fn mit dem gewählten Profil, danach wieder das aktive
function csWith(fn){const v=csKPv();csDev=KP.dev;try{return kpWith(v,fn)}finally{csDev=null}}
// Rendert/prüft fn mit Tastenprofil v ("kb:std" | "kb:<id>" | "pad:<id>"), danach wieder das aktive (nichts wird gespeichert)
function kpWith(v,fn){const sd=KP.dev,sk=kb,sp=pkb;
 try{if(v.startsWith("pad:")){KP.dev="pad";const o=KP.pad.profile.find(p=>"pad:"+p.id===v).ov;pkb=Object.fromEntries(ACTS.map(([a])=>{const x=a in o?pnorm(o[a]):(PSTDV[a]||"");return [a,x?{in:"P:"+x,hold:false}:null]}))}
  else{KP.dev="kb";const o=v==="kb:std"?{}:KP.profile.find(p=>"kb:"+p.id===v).ov,st=STD();kb=Object.fromEntries(ACTS.map(([a])=>[a,o[a]?o[a]:st[a]]))}
  return fn()}finally{KP.dev=sd;kb=sk;pkb=sp}}
// Optionen der Profil-Auswahl (Cheatsheet, Trainer); ✓ = aktives Profil
const kpOpts=(v,cur)=>{const o=(val,n)=>`<option value="${esc(val)}"${val===v?" selected":""}>${esc(n)}${val===cur?" ✓":""}</option>`;
 return `<optgroup label="${esc(T("Keyboard & Mouse"))}">${o("kb:std",T("Game default bindings"))}${KP.profile.map(p=>o("kb:"+p.id,p.name||T("Profile"))).join("")}</optgroup><optgroup label="Controller">${KP.pad.profile.map(p=>o("pad:"+p.id,p.name||T("Profile"))).join("")}</optgroup>`};
function csKeys(){const v=csKPv(),cur=csKPcur();
 return `<span class="cs-keys"><label for="cs-kp">${T("Keys:")}</label> <select id="cs-kp" class="cs-kp" title="${esc(T("Only changes this view, not your active profile"))}">${kpOpts(v,cur)}</select><span class="cs-kn">${esc(csKPname(v))}</span></span>`}
const DL_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>',CPY_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',PRN_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><rect x="7" y="14" width="10" height="6"/></svg>';
// Leiste über dem Cheatsheet: Bild, Drucken
function csBar(b,pre=""){
 return `<div class="cs-bar dbar">${pre}<div class="cs-io"><button type="button" data-cs="png">${DL_SVG}<span>${T("Download image")}</span></button>${navigator.clipboard&&window.ClipboardItem?`<button type="button" data-cs="cimg">${CPY_SVG}<span>${T("Copy image")}</span></button>`:""}<button type="button" data-cs="print">${PRN_SVG}<span>${T("Print")}</span></button></div><p class="small cs-msg" aria-live="polite"></p></div>`}
// html-to-image erst beim ersten Export laden
let h2i=null;
const loadH2I=()=>h2i||(h2i=new Promise((ok,no)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/dist/html-to-image.js";s.onload=()=>window.htmlToImage?ok(window.htmlToImage):no(new Error("html-to-image"));s.onerror=()=>{h2i=null;no(new Error("html-to-image not reachable"))};document.head.append(s)}));
// Google-Fonts fürs Bild selbst einbetten (html-to-image kann die fremden Stylesheets nicht lesen, sonst Ersatzschrift und Text rutscht aus den Boxen)
let csFE=null;
const csFonts=()=>csFE||(csFE=(async()=>{const toData=u=>fetch(u).then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)}));
 const css=await Promise.all([...document.querySelectorAll('link[rel=stylesheet][href^="https://fonts.googleapis.com/"]')].map(l=>fetch(l.href).then(r=>r.text()).catch(()=>"")));
 const blocks=css.join("\n").split(/(?=\/\*[^*]*\*\/\s*@font-face)|(?=@font-face)/).filter(b=>b.includes("@font-face")&&(!/^\/\*/.test(b.trim())||/^\/\*\s*(latin|latin-ext)\s*\*\//.test(b.trim())));
 const out=await Promise.all(blocks.map(async b=>{const m=/url\((https:[^)]+)\)/.exec(b);if(!m)return b;try{return b.replace(m[1],await toData(m[1]))}catch{return ""}}));
 return out.join("\n")})().catch(()=>{csFE=null;return ""}));
// Bild in fester Breite (960 px, 2x) im aktuellen Hell/Dunkel-Look
async function csBlob(el){const lib=await loadH2I();const box=document.createElement("div");box.className="cs-exp";const c=el.cloneNode(true);box.append(c);document.body.append(box);
 try{c.querySelectorAll("svg, svg *").forEach(n=>{const cs=getComputedStyle(n);for(const k of ["fill","stroke","stroke-width","opacity","color"])n.style.setProperty(k,cs.getPropertyValue(k))});await document.fonts.ready;const bg=getComputedStyle(document.body).backgroundColor;const o={pixelRatio:2,backgroundColor:bg,width:c.offsetWidth,height:c.offsetHeight};const fe=await csFonts();if(fe)o.fontEmbedCSS=fe;await lib.toBlob(c,o);return await lib.toBlob(c,o)}finally{box.remove()}}
const csFile=b=>(String(b.titel||"build").replace(/[^\w\-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"build")+"-cheatsheet.png";
function bindCs(root,b){const msg=t=>{const m=root.querySelector(".cs-msg");if(m)m.textContent=t};
 const kp=root.querySelector(".cs-kp");if(kp)kp.onchange=()=>{csKP=kp.value;root.querySelector(".cs").outerHTML=csWith(()=>csHtml(b));bindCs(root,b);root.querySelector(".cs-kp")?.focus()};
 root.querySelector(".cs-bar").onclick=async e=>{const k=e.target.closest("[data-cs]")?.dataset.cs;if(!k)return;const btn=e.target.closest("button");
  if(k==="print"){window.print();return}
  if(k==="png"||k==="cimg"){btn.disabled=true;msg(T("Creating image …"));const art=root.querySelector(".cs");
   try{if(k==="cimg"){const p=csBlob(art);await navigator.clipboard.write([new ClipboardItem({"image/png":p})]);msg(T("Image copied. Paste it in Discord with Ctrl+V."))}
    else{const bl=await csBlob(art),a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download=csFile(b);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);msg("")}}
   catch(x){msg(T("Image could not be created: ")+(x&&x.message||x))}btn.disabled=false;return}}}
// Alte Teilen-Links #s/<token>: nur für angemeldete Mitglieder, leiten auf #build-<id>/cs weiter (ohne Login zeigt route() die Anmeldeseite)
async function renderShare(t){const el=$("v-share");el.innerHTML=`<p class="meta">${T("Loading …")}</p>`;
 const {data}=await sb.from("build_freigaben").select("build_id").eq("token",t).maybeSingle();if(location.hash!=="#s/"+t)return;
 if(data?.build_id&&builds.some(b=>b.id===data.build_id)){location.replace("#build-"+data.build_id+"/cs");return}
 el.innerHTML=`<div class="card cs-bad"><h2>${T("Link not valid")}</h2><p>${T("This share link does not exist or was revoked by the author.")}</p><p><a href="#builds">${T("All builds")} →</a></p></div>`}
