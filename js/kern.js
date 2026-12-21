// kern.js: Nutzer/Rechte, Helfer ($, esc), Schrittformat, Rotations-Abschnitte und -Anzeige, Tasten-/Controller-Symbole
let user=null,member=false,dname="";
// Bearbeiten/Löschen: nur eigene Builds (Import-Builds nur Admins), Admins alle – wird zusätzlich per RLS erzwungen
const canEdit=b=>!!(b&&user&&member&&(isAdmin||(b.owner===user.id&&b.quelle!=="import")||(b.entwurf&&(b.fuer||[]).includes(user.id))));
const all=()=>builds;
let authReady=false;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const EMPA=new Set(["martial","special"]);
// :n = manueller Zeilenumbruch vor diesem Schritt (nur Anzeige, Trainer ignoriert ihn)
const step=x=>{const [a,...f]=String(x).split(":");return {a,h:f.includes("h")&&a!=="martial"&&!a.startsWith("mystic"),c:a==="deflect"&&f.includes("c"),e:EMPA.has(a)&&f.includes("e"),n:f.includes("n")}};
// Schritt wieder als Text: "a", "a:h", "deflect:c", "special:h:e" (e = Empowered, durch vorherigen Buff verändert)
const mkStep=(a,o)=>a+(o.h?":h":"")+(o.c?":c":"")+(o.e&&EMPA.has(a)?":e":"")+(o.n?":n":"");
const empSvg='<svg class="hd" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8c.4 2.3 3.9 3.8 3.9 7.4A3.9 3.9 0 0 1 8 13.2a3.9 3.9 0 0 1-3.9-4c0-1.7.9-2.6 1.6-3.3.1 1.3.7 2 1.4 2.3C7 6 7.3 3.7 8 1.8z"/></svg>';
const empB=()=>'<span class="emb" title="'+esc(T("Empowered: skill is altered by a previous buff"))+'">'+empSvg+'Empowered</span>';
// Deflection kann als „Cancel Deflect“ markiert werden (Schritt "deflect:c", gleiche Taste)
// Light/Heavy Attack gehalten (":h") heißt „Light Charge“/„Heavy Charge“ (nur Anzeige, gespeichert bleibt "heavy:h")
const CHG={light:"Light Charge",heavy:"Heavy Charge"};
const stepNm=x=>{const {a,c,h}=step(x);return c?GT("Cancel Deflect"):h&&CHG[a]?GT(CHG[a]):ANm(a)};
const cdSvg='<svg class="hd" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5 2.5 6.5l3 3"/><path d="M2.8 6.5h6.7a3.5 3.5 0 0 1 0 7H7"/></svg>';
// Rotations-Abschnitte (Opener, Zwischenschritte, Loop): Marker "#Name" (einmalig) bzw. "#@Name" (wird wiederholt) in der flachen Schrittliste; "#!" davor = nur einzeln üben (nicht in „Ganze Rotation“). Ohne Marker = ein unbenannter Abschnitt (ältere Rotationen). Optionale Erklärung zum Abschnitt steht im Marker nach dem ersten Zeilenumbruch ("#@Loop\nText").
const isMk=x=>String(x).charAt(0)==="#";
// Meta-Einträge in schritte (keine Schritte): "%ms|Name1|…|Name8" = Mystic-Skill-Zuweisung 1–8 einer privaten Rotation (leer = frei)
const isMeta=x=>String(x).charAt(0)==="%",MSMK="%ms|";
const msFromS=s=>{const m=(s||[]).map(String).find(x=>x.startsWith(MSMK));const a=m?m.slice(MSMK.length).split("|"):[];return Array.from({length:8},(_,i)=>a[i]||"")};
const msToMk=ms=>{const a=(ms||[]).slice(0,8).map(x=>String(x||"").replace(/\|/g,""));while(a.length&&!a[a.length-1])a.pop();return a.length?[MSMK+a.join("|")]:[]};
function secs(s){const S=[];let c=null;for(const x of s||[]){const v=String(x);if(isMeta(v))continue;if(isMk(v)){let r=v.slice(1);const so=r.charAt(0)==="!";if(so)r=r.slice(1);const l=r.charAt(0)==="@";if(l)r=r.slice(1);const nl=r.indexOf("\n");c={n:nl<0?r:r.slice(0,nl),t:nl<0?"":r.slice(nl+1),loop:l,solo:so,s:[]};S.push(c)}else{if(!c){c={n:"",loop:false,solo:false,s:[]};S.push(c)}c.s.push(v)}}if(!S.length)S.push({n:"",loop:false,solo:false,s:[]});return S}
const multi=S=>S.length>1||!!S[0].n||S[0].loop||!!S[0].solo||!!S[0].t;
const SECT_MAX=3000;const secT=k=>String(k.t||"").replace(/\r/g,"").trim().slice(0,SECT_MAX);
const ser=S=>multi(S)?S.flatMap(k=>["#"+(k.solo?"!":"")+(k.loop?"@":"")+String(k.n||"").replace(/^[@!]+/,"").replace(/[\r\n]+/g," ").slice(0,40)+(secT(k)?"\n"+secT(k):""),...k.s]):S[0].s.slice();
const onlySteps=s=>(s||[]).map(String).filter(x=>!isMk(x)&&!isMeta(x));
const cleanRot=s=>{const S=secs(s).filter(k=>k.s.length);return S.length?ser(S):[]};
const NEWROT=()=>({name:"",s:["#Opener","#@Loop"]});
// Stufe einer Build-Rotation (daten.rot[i].lv): "b" = Basic, "a" = Advanced, leer = ohne Stufe
const RLV={b:"Basic",a:"Advanced"},rlvOf=r=>r&&RLV[r.lv]?r.lv:"";
const rlvB=r=>rlvOf(r)?`<span class="rlv rlv-${r.lv}">${RLV[r.lv]}</span>`:"";
// Gemeinsamer Render-Weg für Rotationen (Build-Ansicht, Editor/Meine Rotationen): Abschnitte mit Schritt-Zeilen je Waffe (wRows).
// chip(i,k,off,cx) zeichnet Schritt i (globaler Index, k = Abschnitt, off = erster Index des Abschnitts).
// Gleiche Schritte ab 4 hintereinander werden zu einem mit Zähler (chip bekommt n = Anzahl, rptGrp in trainer.js)
const stepKey=x=>{const o=step(x);return mkStep(o.a,{...o,n:false})};
function rotSecs(s,b,chip,sep){const S=secs(s),F=onlySteps(s),cx=stepCtx(F,b);let o=0;
 return S.map((k,ki)=>{const off=o;o+=k.s.length;return {k,ki,off,h:k.s.length?wRows(rng(off,k.s.length),cx,(i,n)=>chip(i,k,off,cx,n),sep,i=>stepKey(F[i])):""}})}
// Abschnitt als Karte (Build-Ansicht und Trainer): Kopf mit Nr./Name/Einmalig|Loop, Schritte, Erklärtext rechts
function secBox(k,i,h,note){return `<div class="rsec ${k.loop?"loop":""} ${k.solo?"solo":""}"><div class="rsec-hd"><span class="rsec-no" aria-hidden="true">${i+1}</span><b>${esc(k.n||T("Section {0}",i+1))}</b>${k.loop?`<span class="badge loopb">↻ Loop</span>`:`<span class="badge onceb">${T("Once")}</span>`}${k.solo?`<span class="badge solob" title="${esc(T("Not part of the “Whole rotation” exercise, can be chosen on its own in the trainer"))}">${T("practice separately only")}</span>`:""}</div><div class="rsec-bd${note?" hasn":""}"><div class="rsec-st">${h}</div>${note?`<p class="secnote">${note}</p>`:""}</div></div>`}
function rotView(s,b){const F=onlySteps(s),R=rotSecs(s,b,(i,k,off,cx,n)=>keyChip(F[i],"",cx[i],n>1?"×"+n:""));
 if(!multi(secs(s)))return R[0].h;
 return R.map(({k,h},i)=>k.s.length?secBox(k,i,h,secT(k)?noteH(secT(k),b):""):"").join("")}
// Aktions-Platzhalter im Erklärtext: "{deflect:c}" = Aktion wie ein Schritt (inkl. :h/:c/:e). Gespeichert wird die Aktion, angezeigt die Taste des Betrachters (eigene Belegung/Controller).
const NTK=/\{([a-z][a-z0-9_]*(?::[hce])*)\}/g;
const ntkOk=x=>!!AN[step(x).a];
function ntkChip(x,b){const {a,h,c,e}=step(x),sl=slots(a),mm=/^mystic_(\d)$/.exec(a),m=mm&&b&&b.ms&&b.ms[+mm[1]-1],nm=m&&m.name?GT(m.name):stepNm(x);
 return `<span class="ntk${c?" cdf":""}${e?" emp":""}">${sl.length?sl.map(z=>inputIcon(z.in,h)).join('<span class="or">/</span>'):inputIcon("",false)}<span class="ntn">${c?cdSvg:""}${e?empSvg:""}${esc(nm)}</span></span>`}
const hasNtk=t=>[...String(t||"").matchAll(NTK)].some(m=>ntkOk(m[1]));
function noteH(t,b){const s=String(t||"");let o="",i=0;for(const m of s.matchAll(NTK)){o+=esc(s.slice(i,m.index))+(ntkOk(m[1])?ntkChip(m[1],b):esc(m[0]));i=m.index+m[0].length}return o+esc(s.slice(i))}
const status=t=>{$("status").textContent=t};

// Eingaben benennen
const MODS={Control:"STRG",Alt:"ALT",Shift:"SHIFT",Meta:"META"};
const SPEC={" ":"LEERTASTE",ArrowUp:"PFEIL HOCH",ArrowDown:"PFEIL RUNTER",ArrowLeft:"PFEIL LINKS",ArrowRight:"PFEIL RECHTS",Escape:"ESC",CapsLock:"CAPS"};
const baseKey=e=>{if(MODS[e.key])return MODS[e.key];if(e.code==="Backquote")return "`";let m=/^Digit(\d)$/.exec(e.code);if(m)return m[1];m=/^Numpad(\w+)$/.exec(e.code);if(m)return "NUM "+m[1].toUpperCase();if(SPEC[e.key])return SPEC[e.key];return e.key.toUpperCase()};
const combo=e=>{const p=[];if(e.ctrlKey&&e.key!=="Control")p.push("STRG");if(e.altKey&&e.key!=="Alt")p.push("ALT");if(e.shiftKey&&e.key!=="Shift")p.push("SHIFT");p.push(baseKey(e));return p.join("+")};
const mouseOf=b=>({0:"Maus links",1:"Mausrad-Klick",2:"Maus rechts",3:"Maus 4",4:"Maus 5"}[b]||"Maus "+(b+1));
const wheelOf=e=>e.deltaY<0?"Mausrad hoch":"Mausrad runter";
const slots=a=>PAD()?(pkb[a]?[pkb[a]]:[]):[kb[a]?.k,kb[a]?.m].filter(Boolean);
// Icons für Tasten, Maus und Halten
// Anzeige-Namen für gespeicherte Eingaben (Werte wie "STRG+1" oder "Maus links" bleiben unverändert gespeichert)
const KEYN={STRG:"Ctrl",LEERTASTE:"Space","PFEIL HOCH":"Arrow up","PFEIL RUNTER":"Arrow down","PFEIL LINKS":"Arrow left","PFEIL RECHTS":"Arrow right","Maus links":"Mouse left","Maus rechts":"Mouse right","Mausrad-Klick":"Wheel click","Maus 4":"Mouse 4","Maus 5":"Mouse 5","Mausrad hoch":"Wheel up","Mausrad runter":"Wheel down"};
const isPadV=v=>String(v||"").startsWith("P:");
const keyTxt=v=>isPadV(v)?v.slice(2).split("+").map(padNm).join(" + "):MS[v]?T(KEYN[v]||v):String(v||"").split("+").map(k=>KEYN[k]?T(KEYN[k]):k).join("+");
const KL={"`":"^ / `",STRG:"Ctrl",SHIFT:"⇧ Shift",TAB:"Tab ⇥",LEERTASTE:"Space",ESC:"Esc",CAPS:"⇪ Caps",ALT:"Alt",META:"Win",ENTER:"Enter ↵",BACKSPACE:"⌫","PFEIL HOCH":"↑","PFEIL RUNTER":"↓","PFEIL LINKS":"←","PFEIL RECHTS":"→"};
const MS={"Maus links":"L","Maus rechts":"R","Mausrad-Klick":"M","Maus 4":"4","Maus 5":"5","Mausrad hoch":"U","Mausrad runter":"D"};
function mouseSvg(w){const on=c=>c?'class="hl"':'';
 return `<svg class="ms" viewBox="0 0 30 42" aria-hidden="true"><rect x="5" y="3" width="22" height="36" rx="11" class="bd"/><path d="M16 3A11 11 0 0 0 5 14v4h11z" ${on(w==="L")}/><path d="M16 3a11 11 0 0 1 11 11v4H16z" ${on(w==="R")}/><rect x="13.5" y="7" width="5" height="8" rx="2.5" class="${"MUD".includes(w)?"hl":"wh"}"/><rect x="1.5" y="20" width="4" height="6" rx="1.5" class="${w==="5"?"hl":"sd"}"/><rect x="1.5" y="27.5" width="4" height="6" rx="1.5" class="${w==="4"?"hl":"sd"}"/>${w==="U"?'<path d="M16 0l-3 4h6z" class="ar"/>':""}${w==="D"?'<path d="M16 22l-3-4h6z" class="ar"/>':""}</svg>`}
const kc=k=>{const l=KL[k]?T(KL[k]):k;return `<kbd class="kc${l.length>3?" w":""}">${esc(l)}</kbd>`};
const holdSvg='<svg class="hd" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/></svg>';
// Controller-Symbole (eigene, ruhige Inline-SVG): Aktionstasten rund, Schultertasten/Trigger als Kappe, Steuerkreuz mit markierter Richtung, Sticks als Ring
const PADN={xbox:{A:"A",B:"B",X:"X",Y:"Y",LB:"LB",RB:"RB",LT:"LT",RT:"RT",BACK:"View",START:"Menu",LS:"LS",RS:"RS"},ps:{A:"Cross",B:"Circle",X:"Square",Y:"Triangle",LB:"L1",RB:"R1",LT:"L2",RT:"R2",BACK:"Create",START:"Options",LS:"L3",RS:"R3"}};
const PDIR={UP:"D-pad up",DOWN:"D-pad down",LEFT:"D-pad left",RIGHT:"D-pad right"};
const padNm=t=>{if(PDIR[t])return T(PDIR[t]);const n=(PADN[lay()]||PADN.xbox)[t]||t;return lay()==="ps"&&PSG[t]?T(n):n};
const PSG={A:'<path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/>',B:'<circle cx="8" cy="8" r="4.6"/>',X:'<rect x="3.7" y="3.7" width="8.6" height="8.6" rx=".6"/>',Y:'<path d="M8 3.2l5 8.6H3z"/>'};
const dpSvg=d=>{const r={UP:[6,1.2,4,5.3],DOWN:[6,9.5,4,5.3],LEFT:[1.2,6,5.3,4],RIGHT:[9.5,6,5.3,4]};return `<svg class="pdg" viewBox="0 0 16 16" aria-hidden="true">${Object.entries(r).map(([k,[x,y,w,h]])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" class="${k===d?"hl":"dim"}"/>`).join("")}<rect x="6" y="6" width="4" height="4" class="dim"/></svg>`};
function padKey(t){const ps=lay()==="ps",n=padNm(t);
 if(PSG[t])return `<kbd class="kc pd fc">${ps?`<svg class="pdg" viewBox="0 0 16 16" aria-hidden="true">${PSG[t]}</svg>`:esc(t)}</kbd>`;
 if(PDIR[t])return `<kbd class="kc pd dp">${dpSvg(t)}</kbd>`;
 if(t==="LS"||t==="RS")return `<span class="mi"><kbd class="kc pd fc stk"><svg class="pdg" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><circle cx="8" cy="8" r="2.4" class="hl"/></svg></kbd><em>${esc(n)}</em></span>`;
 if(PMOD.includes(t))return `<kbd class="kc pd ${t[1]==="T"?"tg":"sh"}">${esc(n)}</kbd>`;
 return `<kbd class="kc pd w">${esc(n)}</kbd>`}
function inputIcon(v,hold){if(!v)return '<kbd class="kc none">?</kbd>';
 if(isPadV(v))return `<span class="ii pdi" title="${esc(keyTxt(v))}${hold?" ("+T("hold")+")":""}">${v.slice(2).split("+").map(padKey).join('<span class="plus">+</span>')}${hold?`<span class="hb">${holdSvg}${T("hold")}</span>`:""}</span>`;
 const m=MS[v];const lab=m==="4"?"M4":m==="5"?"M5":m==="U"?T("Wheel")+" ↑":m==="D"?T("Wheel")+" ↓":m==="M"?T("Wheel"):"";
 const ic=m?`<span class="mi">${mouseSvg(m)}${lab?`<em>${lab}</em>`:""}</span>`:v.split("+").map(kc).join('<span class="plus">+</span>');
 return `<span class="ii" title="${esc(keyTxt(v))}${hold?" ("+T("hold")+")":""}">${ic}${hold?`<span class="hb">${holdSvg}${T("hold")}</span>`:""}</span>`}
// rp = Zähler-Text für gruppierte Wiederholungen ("×11", im Trainer "3/11")
function keyChip(x,cls="",sub="",rp=""){const {a,h,c,e}=step(x);const s=slots(a);if(c)cls+=" cdf";if(e)cls+=" emp";if(rp)cls+=" rpt";
 const body=s.length?s.map(z=>inputIcon(z.in,h)).join(`<span class="or">${T("or")}</span>`):inputIcon("",false);
 return `<span class="key ${cls}${sub&&sub.sk?" hsk":""}"${AH[a]?` title="${esc(ANm(a)+ahT(a))}"`:""}><span class="kg">${sub&&sub.sk||""}${body}</span><small>${c?`<span class="cdm">${cdSvg}</span>`:""}${esc(stepNm(x))}</small>${e?empB():""}${sub&&(sub.t||typeof sub==="string")?`<em class="ctx">${sub.i||""}<span>${esc(sub.t??sub)}</span></em>`:""}${rp?`<span class="rptn" title="${esc(T("Repeated {0} times",rp.split(/[×/]/).pop()))}">${esc(rp)}</span>`:""}</span>`}

// ===== Emoji-Auswahl für Kommentarfelder =====
// EMO_BTN in eine Formular-.row setzen (oder EMO_BTN("id") für ein bestimmtes Textfeld): Klick öffnet die Auswahl, ein Emoji wird an der Cursorstelle ins Textfeld des Formulars eingefügt.
const EMOJIS=["😀 😃 😄 😁 😆 😅 😂 🤣 🥲 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫠 😏 😒 🙄 😬 😮‍💨 🤥 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵 🥶 🥴 😵 😵‍💫 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 🫤 😟 🙁 😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👻 👽 🤖 😺 😹 😻 🙈 🙉 🙊","👍 👎 👌 🤌 🤏 ✌️ 🤞 🫶 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👋 🤚 ✋ 🖖 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💪 🦾 🫵 👀 👁️ 🧠 🫀 💋 🙇 🤦 🤷 💃 🕺 🧘 🏃 🧙 🧝 🧛 🥷 🦸","❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❤️‍🔥 💕 💞 💓 💗 💖 💘 💝 💯 💢 💥 💫 💦 💨 💬 💭 💤 ✨ ⭐ 🌟 🔥 ⚡ 🌈 ☀️ 🌙 ❄️ 🌊 🎉 🎊 🎁 🏆 🥇 🥈 🥉 🎯 🎮 🎲 🧩 🎵 🎶 🔔 📣 💡 🔑 💎 💰 🪙 ⏰ ⌛ 📌 📝 📅","⚔️ 🗡️ 🏹 🛡️ 🪓 🔪 🪄 🔮 🧪 💣 🧨 🏯 ⛩️ 🎎 🏮 🎐 🀄 🥢 🍵 🍶 🍜 🍙 🍡 🥟 🍚 🍣 🍕 🍔 🍟 🍰 🍪 🍫 🍺 🍻 🥂 ☕ 🧋","🐉 🐲 🦊 🐺 🐯 🐱 🐶 🐼 🐻 🐰 🐸 🐍 🦅 🦉 🐦 🐔 🐧 🐟 🦋 🐝 🐞 🦄 🐴 🌸 🌺 🌹 🌷 🌻 🍀 🍁 🍂 🌿 🌲 🎋 🍄 ⛰️ 🌋 🌕 🌑","✅ ☑️ ✔️ ❌ ❎ ➕ ➖ ❓ ❔ ❗ ❕ ‼️ ⁉️ ⚠️ 🚫 ⛔ 🆗 🆕 🆒 🔝 🔜 🔄 ⬆️ ⬇️ ⬅️ ➡️ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪"].join(" ").split(" ");
const EMO_BTN=ta=>`<span class="emo-w"><button type="button" class="ib emo-b"${ta?` data-ta="${ta}"`:""} aria-haspopup="true" aria-expanded="false" title="${esc(T("Insert emoji"))}" aria-label="${esc(T("Insert emoji"))}">🙂</button></span>`;
// Fest am Fenster ausrichten (nicht vom Scrollbereich abgeschnitten), immer ganz sichtbar; o = Versatz, falls ein Vorfahr (z. B. backdrop-filter) der Bezugsrahmen ist
function emoPlace(p,b){p.style.left=p.style.top="0px";const o=p.getBoundingClientRect(),r=b.getBoundingClientRect(),w=o.width,h=o.height,m=8;
 let x=Math.min(r.left,innerWidth-w-m),y=r.bottom+6;if(y+h>innerHeight-m)y=r.top-6-h;x=Math.max(m,x);y=Math.max(m,Math.min(y,innerHeight-h-m));
 p.style.left=x-o.left+"px";p.style.top=y-o.top+"px"}
function emoClose(){document.querySelectorAll(".emo-p").forEach(p=>{p.previousElementSibling?.setAttribute("aria-expanded","false");p.remove()})}
document.addEventListener("click",e=>{
 const b=e.target.closest(".emo-b"),pk=e.target.closest(".emo-p button");
 if(pk){const bt=pk.closest(".emo-p").previousElementSibling;if(bt&&bt.dataset.rx&&typeof rxPick==="function"){emoClose();rxPick(bt.dataset.rx,pk.textContent);return}const ta=(bt&&bt.dataset.ta&&$(bt.dataset.ta))||pk.closest("form")?.querySelector("textarea");if(ta){const u=ta.dataset.cur!=null,s=u?ta.selectionStart:ta.value.length,en=u?ta.selectionEnd:s,v=pk.textContent;
  if(ta.maxLength>0&&ta.value.length-(en-s)+v.length>ta.maxLength)return;
  ta.setRangeText(v,s,en,"end");ta.dispatchEvent(new Event("input",{bubbles:true}));ta.focus({preventScroll:true})}return}
 if(b){const open=b.nextElementSibling?.classList.contains("emo-p");emoClose();if(open)return;
  const p=document.createElement("div");p.className="emo-p";p.setAttribute("role","group");p.setAttribute("aria-label",T("Insert emoji"));
  p.innerHTML=EMOJIS.map(x=>`<button type="button">${x}</button>`).join("");b.after(p);b.setAttribute("aria-expanded","true");
  emoPlace(p,b);p.querySelector("button").focus({preventScroll:true});return}
 if(!e.target.closest(".emo-p"))emoClose()});
const emoRe=()=>{const p=document.querySelector(".emo-p");if(p)emoPlace(p,p.previousElementSibling)};addEventListener("resize",emoRe);document.addEventListener("scroll",emoRe,true);
document.addEventListener("focusin",e=>{if(e.target.matches?.(".vg-kf textarea,#n-d"))e.target.dataset.cur=1});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;const p=document.querySelector(".emo-p");if(!p)return;e.stopPropagation();const b=p.previousElementSibling;emoClose();b?.focus()},true);
