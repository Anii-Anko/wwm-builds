// builds.js: Build-Liste, Build-Ansicht, Mystic Skills, Path-Abzeichen, Video
// Liste
$("fp").innerHTML=`<option value="">${T("All Martial Paths")}</option>`+PATHS.map(p=>opt(p)).join("");
$("ft").innerHTML=`<option value="">${T("All tags")}</option>`+TAGS.map(t=>opt(t)).join("");
function renderList(){
 bwTabUpd();if(wishTab){renderWishes();return}
 bwLoad().then(bwCnt);
 const q=$("q").value.toLowerCase(),p=$("fp").value,t=$("ft").value,s=$("fs").value;
 const fv=favTab&&favs;
 const r=all().filter(b=>(!fv||favs.has(b.id))&&(!p||bPaths(b).includes(p))&&(!s||(s==="entwurf"?b.entwurf&&(b.owner===user?.id||b.fuer.includes(user?.id)):(s==="import")===(b.quelle==="import")))&&(!t||b.tags.includes(t))&&(!q||(b.titel+" "+b.autor+" "+bPaths(b).join(" ")+" "+b.waffen.join(" ")).toLowerCase().includes(q)));
 {const n=all().length;$("b-cnt").textContent=n?(r.length<n?T("{0} of {1} builds",r.length,n):T(n===1?"{0} build":"{0} builds",n)):""}
 $("list").innerHTML=r.length?r.map(b=>{const m=seenMark(b);const fs=bFams(b),pf=fs[0];const nr=b.rot.length;return `<a class="card bc${PCOL[pf]?" pt":""}${fs.length>1?" pm":""}"${PCOL[pf]?` style="--pc:${PCOL[pf]}${fs.length>1?`;--pc2:${PCOL[fs[1]]}`:""}"`:""} href="#build-${esc(b.id)}"><div class="bc-top">${bcEmb(b)}<div class="bc-x"><div class="bc-hd"><h3 title="${esc(pathsTxt(b))}">${bcName(b)}</h3><span class="bc-r">${entB(b)}${m}${favBtn(b)}</span></div><div class="bc-w">${b.waffen.filter(Boolean).map(w=>wNm(w)).join("")}</div></div></div><div class="bc-ft"><span class="bc-m">${b.quelle==="import"?`<b class="bc-imp" title="${esc(T("Imported build"))}">Import</b>`:`<b class="bc-by" title="${esc(T("Author"))}">${mpN(b.owner,b.autor)}</b>`}<i>·</i><span title="Patch">Patch ${esc(b.patch)}</span><i>·</i><span title="${esc(T("Rotations"))}">${nr} ${T("Rot.")}</span></span>${b.tags.length||bcRest(b)?`<span class="bc-t">${bcRest(b)?`<span class="bc-z" title="${esc(b.titel)}">${esc(bcRest(b))}</span>`:""}${b.tags.map(x=>`<span>${esc(x)}</span>`).join("")}</span>`:""}</div></a>`}).join(""):fv&&!all().some(b=>favs.has(b.id))?`<div class="card empty"><h3>${T("No favorites yet")}</h3><p class="meta">${T("Mark builds with the star {0}, then you will find them here.",STAR.replace("<svg",'<svg style="width:15px;height:15px;vertical-align:-2px;fill:currentColor"'))}</p></div>`:s==="entwurf"?`<div class="card empty"><h3>${T("No drafts")}</h3><p class="meta">${T("Save a build with “Save draft”, then only you can see it and you will find it here.")}</p></div>`:fv?`<div class="card empty"><h3>${T("No matches")}</h3><p class="meta">${T("None of your favorites match the filters.")}</p></div>`:`<div class="card empty"><h3>${T("No builds yet")}</h3><p class="meta">${T("Add the guild’s first build.")}</p><a class="btn pri" href="#neu">${T("Add build")}</a></div>`;
}
["q","fp","ft","fs"].forEach(i=>$(i).addEventListener("input",renderList));

// Detail
let pick=null;
const badge=p=>p==="must"?`<span class="badge must">${T("Required")}</span>`:`<span class="badge opt">${T("Optional")}</span>`;
let ICONS={},formAutor=null,formLink="";
// Mystic Skills: [Kategorie, Beschreibung (englisch, gekürzt)] – Quellen: game8.co, Ingame-Kategorien, where-winds-meet.fandom.com, whereguildsmeet.org, bloxodes.com, allthings.how; leere Kategorie = unsicher
const MYS={
"Contortion":["Puzzle","Shrinks you to 0.3x size to fit through tight spaces; no weapon attacks, climbing, riding or swimming while shrunk. Use again to revert."],
"Paired Radiance":["Entertainment","Unlocks at Partnership Lv. 3. With a partner in your team, teleports you both to a random ally for a shared Paired Radiance animation."],
"Cyclone Spin":["Entertainment","Unlocks at Discipleship Lv. 4. Up to five Disciples in your team leap onto the Master to form Cyclone Spin."],
"Nightborne Glow":["Support","Summons fireflies that light up dark areas around you for 30s."],
"Goosy Slide":["Entertainment","Goose-themed skill that gives a chance to instantly clear eligible Campaign boss stages, with a daily use limit."],
"Snow Lion Form":["Entertainment","Transform into a Snow Lion with its own set of skills. Only usable in Liangzhou."],
"Bursting Nine":["Area Debuff","Fires a shower of Bronze Arrows for area damage and inflicts Cripple (no jumping for 5s)."],
"World to Sword":["Single-target Burst","Stores your excess healing in a sword and releases it as Qi blades at nearby targets. Unlocked via the Wandering Tale Raven's Testament."],
"Inkwash Splendor":["Area Debuff","Dashes forward with brush strikes; a follow-up is available within 3s after the first hit. Out of combat, creates Calligraphy Treasures."],
"Dear Sword":["Area DMG","Sword and fan strikes that build Sword Essence. Outside the Arena, a party member with the skill can join a Rapport Combo."],
"Tai Chi":["Puzzle","Pulls and whirls enemies; especially effective against shield-bearing enemies."],
"Meridian Touch":["Puzzle","Strikes vital points to immobilize and break Qi; weak against bosses."],
"Celestial Seize":["Puzzle","Pulls distant objects and disarms enemies."],
"Cloud Steps":["Puzzle","Leaps to a marked spot and stomps enemies' shoulders."],
"Lion's Roar":["Area Debuff","Slams a bell for damage, then roars to hit enemies in an area many times."],
"Leaping Toad":["Area Debuff","Flips back and lunges, applying Toad Venom; ends in a knockdown slam."],
"Ghost Bind":["Area DMG","Immobilizes up to 6 targets and breaks their vital points."],
"Guardian Palm":["Area DMG","Smites the ground for area damage and can knock targets back."],
"Flaming Meteor":["Area DMG","Leaps and hurls a flaming spear, then crashes down; grants damage reduction."],
"Flute of the Tides":["Area DMG","Starfall of notes, followed by a flute that strikes nearby targets."],
"Talon Strike":["Single-target Control","Breaks defense with a swipe, then follows with three hits."],
"Yaksha Rush":["Single-target Control","Lunges forward to break defense and knock the enemy up."],
"Free Morph":["Single-target Control","Kick barrage that launches the target, ending in an area slam."],
"Wolflike Frenzy":["Single-target Control","Knocks an enemy down, then unleashes rapid strikes and an upward swing."],
"Soaring Spin":["Single-target Control","Qi-charged thrust into a spiral strike that inflicts Healing Reduction."],
"Dragon's Breath":["Single-target Burst","Drink to become Intoxicated, then breathe fire over two hits, plus Ignition."],
"Drunken Poet":["Single-target Burst","Up to five strikes that knock back and inflict Drunken Haze."],
"Dragon Head":["Single-target Burst","Shapes fallen leaves into a dragon head that strikes and knocks back."],
"Blinding Mist":["Support","Poison mist blinds enemies for 5s; can be followed by Touch of Death."],
"Serene Breeze":["Support","Quick recovery when hit; damages enemies and slows their Endurance recovery."],
"Golden Body":["Support","Grants a shield, Qi recovery, Fortitude and damage reduction."],
"Ghostly Steps":["Support","Cuts ground dodge Endurance cost by 40% and extends Untargetable."],
"Honking Havoc":["Support","Summons a goose for area damage that inflicts Breath-hold."],
"Veil of Stillness":["Support","Makes you harder for enemies to detect for a short time."],};
// Mystic Skill Enlightenment (ab Tier 6, eine Variante wählbar). t: d=Damage, e=Energy, m=Mechanism Enhancement; v=Vitality, cd=Cooldown (s), tag=Typ-Tag, ar=Recommended for Arena.
// Quelle: Aniis Ingame-Screenshots (15.12., Werte wie im Spiel angezeigt) + whereguildsmeet.org (Detailtexte, Flaming Meteor komplett). null = unbekannt.
const MSE={
"Lion's Roar":[{t:"d",n:"Lion's Roar",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:30,cd:12,tag:"Knockback"},{t:"m",n:"Lion's Roar - Throw",s:"Unlocks subsequent combos.",d:"Spend 10 Vitality on a follow-up: kick the bronze bell for a hit that cannot be blocked or deflected.",v:30,cd:12,tag:"Knockback",ar:1}],
"Leaping Toad":[{t:"d",n:"Leaping Toad",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:25,cd:8,tag:"Damage"},{t:"m",n:"Leaping Toad - Fury",s:"Taking damage during a flip enhances skills.",d:"Taking a hit during the flip: +30% impact damage that cannot be blocked or deflected; the 3rd stage then costs no Vitality.",v:25,cd:8,tag:"Damage",ar:1}],
"Guardian Palm":[{t:"d",n:"Guardian Palm (Basic Branch)",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:30,cd:8,tag:"Damage"},{t:"m",n:"Guardian Palm - Breach",s:"Cannot be used in mid-air, but can break the enemy's Tenacity effect.",d:"+10s cooldown, -20% base damage, +2 m chase range. Every hit breaks Tenacity (+40 Qi damage).",v:30,cd:18,tag:"Damage"}],
"Dragon's Breath":[{t:"d",n:"Dragon's Breath",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:20,cd:6,tag:"Burn"},{t:"m",n:"Dragon's Breath: Smolder",s:"No longer applies Combustion. Applies Smolder instead.",d:"Cooldown 12s. Each hit applies Smolder (damage every 0.5s for 4s); both hits on the same target add one more.",v:20,cd:12,tag:"Burn"}],
"Drunken Poet":[{t:"d",n:"Drunken Poet",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:10,cd:null,tag:"Damage"},{t:"m",n:"Drunken Poet: Illusion",s:"Instead of Alcoholic Breath, inflicts Bewilderment and Cripple. Attacks are accompanied by Shadow Drunk combo attacks.",d:"1st stage cooldown 15s. Bewilderment: extra hit when the target's Endurance drops below 10%. Cripple: no jumping for 7s, +40% dodge cost.",v:10,cd:15,tag:"Damage"}],
"Dragon Head":[{t:"d",n:"Dragon Head",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:100,cd:120,tag:"Damage"},{t:"m",n:"Dragon Head - Tide",s:"Reduces Vitality cost and base damage. Deals bonus damage when hitting specific targets.",d:"-20 Vitality, -30% base damage. Double damage against non-player targets without Qi. Stacks Surging Waves (+1.25% damage each, up to 40).",v:80,cd:120,tag:"Damage"}],
"Blinding Mist":[{t:"d",n:"Blinding Mist",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:40,cd:45,tag:"Assassination"},{t:"m",n:"Blinding Mist - Seal",s:"Enemies within the mist cannot cast Execute skills. Increases the cooldown of this skill.",d:"Silence ends 3s after you leave the mist. Cooldown 120s.",v:40,cd:120,tag:"Assassination"}],
"Ghostly Steps":[{t:"e",n:"Ghostly Steps",s:"Reduces Vitality cost.",d:"-5 Vitality.",v:35,cd:60,tag:"Dodge"},{t:"m",n:"Ghostly Steps: Shadow",s:"Leaves an Afterimage behind on Perfect Dodge, which can deal damage.",d:"The Afterimage explodes after 0.8s; its damage cannot be deflected.",v:40,cd:60,tag:"Dodge"}],
"Honking Havoc":[{t:"d",n:"Honking Havoc (Basic Branch)",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:60,cd:40,tag:"Breath-hold"},{t:"m",n:"Honking Havoc: Downflurry",s:"Obtains the Feather Down effect. Summons a goose for assist attacks.",d:"8s after casting: Feather Down for 15s. Martial Art hits summon a goose (2 kicks, Qi damage), every 3s, up to 3 times; -75% against Online Mode bosses.",v:60,cd:40,tag:"Breath-hold"}],
"Flaming Meteor":[{t:"d",n:"Flaming Meteor",s:"Increases damage.",d:"+6% damage (skill coefficient).",v:60,cd:30,tag:"Damage"},{t:"m",n:"Flaming Meteor - Gather",s:"Increases throwing quantity and range.",d:"Throws one more flaming blade at an additional target, slightly longer range; repeated identical damage on one target -30%.",v:60,cd:30,tag:"Damage",src:"whereguildsmeet.org"}]};
const ENT={d:"Damage Enhancement",e:"Energy Enhancement",m:"Mechanism Enhancement"};
// gewählte Variante eines Slots: x.en = "d"|"e"|"m" (fehlt = nicht gesetzt)
const enlOf=(name,en)=>en&&MSE[name]?MSE[name].find(o=>o.t===en):null;
const enlShort=o=>{const p=o.n.split(/ - |: /);return o.t==="m"&&p[1]?p[1]:GT(ENT[o.t]).split(" ")[0]};
const enlStat=o=>[`${GT("Vitality")}: ${o.v??"?"}`,`${GT("Cooldown")}: ${o.cd!=null?o.cd+"s":"?"}`].join(" · ");
const enlLi=(o,act)=>`<li class="${act?"on":""}"><div class="enh"><span class="ent en-${o.t}">${esc(GT(ENT[o.t]))}</span><b>${esc(GT(o.n))}</b></div><span class="enS">${esc(GT(o.s))}</span><span class="meta">${esc(GT(o.d))}</span><span class="enM">${enlStat(o)}<span class="tag">${esc(GT(o.tag))}</span>${o.ar?`<span class="enA">${esc(GT("Recommended for Arena."))}</span>`:""}${o.src?`<span class="meta"> · ${T("Source")}: ${esc(o.src)}</span>`:""}</span></li>`;
const enlList=(name,sel)=>{const l=MSE[name];if(!l)return "";const o=enlOf(name,sel);return `<details class="lxt"><summary>✦ ${esc(GT("Enlightenment"))}${o?`: ${esc(GT(o.n))}`:` · ${T("Tier 6, choose one")}`}</summary><ol class="enl">${l.map(x=>enlLi(x,x.t===sel)).join("")}</ol></details>`};
const enlB=(name,en)=>{const o=enlOf(name,en);return o?` <span class="tierb enb en-${o.t}" title="${esc(GT(ENT[o.t])+": "+GT(o.s))}">✦ ${esc(enlShort(o))}</span>`:""};
const enlSeg=(name,en)=>{const l=MSE[name];if(!l)return "";return `<span class="enlab" title="${esc(T("Tier 6, choose one"))}">✦ ${esc(GT("Enlightenment"))}</span><div class="seg enl" role="group" aria-label="${esc(GT("Enlightenment"))}"><button type="button" class="${en?"":"on"}" data-en="">${T("None")}</button>${l.map(o=>`<button type="button" class="${o.t===en?"on":""}" data-en="${o.t}" title="${esc(GT(o.n)+" – "+GT(o.s))}">${esc(enlShort(o))}</button>`).join("")}</div>`};
// Martial-Path-Abzeichen wie im Spiel: Farbe + Familien-Symbol + Pfad-Symbol (Icons in Tabelle icons, key path:...)
const PCOL={Bellstrike:"#3f5f8f",Stonesplit:"#83463f",Silkbind:"#55705a",Bamboocut:"#665a85"};
const PROLE={"Bellstrike - Umbra":"DPS Melee Combat","Bellstrike - Splendor":"DPS Melee Combat","Bellstrike - Bolt":"DPS Melee Combat","Stonesplit - Might":"Tank Melee Combat","Stonesplit - Strength":"DPS Melee Combat","Silkbind - Jade":"DPS Ranged Combat","Silkbind - Deluge":"Heal Ranged Combat","Silkbind - Wings":"Buff Ranged Combat","Bamboocut - Wind":"DPS Melee Combat","Bamboocut - Dust":"DPS Ranged Combat","Bamboocut - Kite":"DPS Melee Combat","Bamboocut - Draught":"DMG Melee Combat"};
const pathB=(p,role)=>{const f=String(p||"").split(" - ")[0];if(p==="Universal"){const u=ico("path:Universal","pu");return `${u?`<span class="pb" style="--pc:#6a6a6a">${u}</span>`:""}${esc(GT(p))}`}if(!PCOL[f])return esc(GT(p||""));const ic=ico("path:"+f,"pf")+ico("path:"+p);return `${ic?`<span class="pb" style="--pc:${PCOL[f]}" title="${esc(GT(PROLE[p]||""))}">${ic}</span>`:""}${esc(GT(p))}${role&&PROLE[p]?` <span class="prole">· ${esc(GT(PROLE[p]))}</span>`:""}`};
// Gemischte Martial Arts: Pfade aus beiden Waffen (alte Builds ohne bekannte Waffe: gespeicherter Pfad)
const bPaths=b=>{const ps=[...new Set((b&&b.waffen||[]).map(w=>W2P[w]).filter(Boolean))];return ps.length?ps:(b&&b.path?[b.path]:[])};
const bFams=b=>[...new Set(bPaths(b).map(p=>p.split(" - ")[0]).filter(f=>PCOL[f]))];
const pShort=p=>String(GT(p)).split(" - ").pop();
const pathsB=(ps,role)=>{if(ps.length<2)return pathB(ps[0]||"",role);const c=ps.map(p=>PCOL[p.split(" - ")[0]]||"#6a6a6a"),ic=ps.map(p=>ico("path:"+p)||ico("path:"+p.split(" - ")[0])).join("");return `<span class="pb pmx" style="--pc:${c[0]};--pc2:${c[1]}" title="${esc(ps.map(p=>GT(p)+(PROLE[p]?" · "+GT(PROLE[p]):"")).join(" + "))}">${ic}</span>${T("Mixed")}${role?` <span class="prole">· ${ps.map(p=>esc(GT(p))).join(" + ")}</span>`:` <span class="prole">· ${ps.map(p=>esc(pShort(p))).join(" + ")}</span>`}`};
const pathsTxt=b=>bPaths(b).map(p=>GT(p)).join(" + ");
const ico=(k,cls="")=>ICONS[k]?`<span class="ico ${cls}" style="--m:url(${ICONS[k]})" aria-hidden="true"></span>`:"";
// Build-Karte: Wappen (bei gemischten Paths zwei Symbole), Path als Überschrift, vom Titel nur, was nicht schon als Path oder Tag auf der Karte steht („Full Max“)
const bcEmb=b=>{const ps=bPaths(b).slice(0,2),ic=ps.map(p=>ico("path:"+p)||ico("path:"+p.split(" - ")[0])).join("");return ic?`<span class="bc-em${ps.length>1?" two":""}" aria-hidden="true">${ic}</span>`:""};
const bcName=b=>{const ps=bPaths(b);return esc(ps.length>1?ps.map(pShort).join(" + "):ps.length?String(GT(ps[0])).replace(" - ","\u00a0- "):b.titel)};
const bcRest=b=>{const ps=bPaths(b);if(!ps.length)return "";const weg=new Set([...ps.flatMap(p=>p.split(" - ")),...b.tags,"build"].map(x=>x.toLowerCase()));
 return String(b.titel||"").split(/\s+/).filter(w=>!w.split("/").every(x=>weg.has(x.toLowerCase()))&&!/^[-–—+&|:·]+$/.test(w)).join(" ")};
const slotCards=(arr,kind)=>arr.filter(x=>x&&x.name).map(x=>`<div class="sl${kind!=="ms"&&rarOf(x.name)?" rr r-"+rarOf(x.name)[0]:""}"><div class="row" style="justify-content:space-between"><b>${ico(kind+":"+x.name,"sli")}${esc(GT(x.name))}${kind==="ms"?enlB(x.name,x.en):rarB(x.name)}${tierB(x.tier)}</b>${badge(x.prio)}</div>${kind!=="ms"?tierList(x.name,x.tier):x.en?enlList(x.name,x.en):""}${x.prio!=="must"&&x.alt?`<div class="meta">${T("Alternative")}: ${esc(GT(x.alt))}${kind==="ms"?enlB(x.alt,x.altEn):rarB(x.alt)}${tierB(x.altTier)}</div>${kind!=="ms"&&IWT[x.alt]?tierList(x.alt,x.altTier):""}`:""}</div>`).join("")||`<p class="meta">${T("Nothing entered.")}</p>`;
const PEN_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',BIN_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';
// Video per externem Link (daten.video): YouTube/Vimeo erst nach Klick laden (Datenschutz), Dateien direkt per <video>
function vidStart(t){if(!t)return 0;if(/^\d+$/.test(t))return +t;const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0}
function parseVid(raw){
 const v=String(raw||"").trim();if(!/^https:\/\//i.test(v)||v.length>500)return null;
 let u;try{u=new URL(v)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password)return null;
 const h=u.hostname.toLowerCase().replace(/^(www|m)\./,""),p=u.pathname.split("/").filter(Boolean);let id="";
 if(h==="youtu.be")id=p[0];
 else if(h==="youtube.com"||h==="youtube-nocookie.com"||h==="music.youtube.com"){id=p[0]==="watch"||!p.length?u.searchParams.get("v"):["shorts","embed","live","v"].includes(p[0])?p[1]:""}
 if(id!==""){if(!/^[\w-]{11}$/.test(id||""))return null;return {t:"yt",id,start:vidStart(u.searchParams.get("t")||u.searchParams.get("start")),url:u.href}}
 if(h==="vimeo.com"||h==="player.vimeo.com"){const q=h==="vimeo.com"?p:p.slice(1);if(h==="player.vimeo.com"&&p[0]!=="video")return null;const n=q.find(x=>/^\d{5,12}$/.test(x));if(!n)return null;const k=q[q.indexOf(n)+1];const hh=u.searchParams.get("h")||(/^[0-9a-f]{6,20}$/i.test(k||"")?k:"");return {t:"vimeo",id:n,h:/^[0-9a-f]{6,20}$/i.test(hh)?hh:"",url:u.href}}
 // Twitch: Clips (clips.twitch.tv/SLUG, twitch.tv/KANAL/clip/SLUG) und Videos (twitch.tv/videos/ID); Streamable (streamable.com/CODE)
 if(h==="clips.twitch.tv"||h==="twitch.tv"){const c=h==="clips.twitch.tv"?(p[0]==="embed"?u.searchParams.get("clip"):p[0]):p[1]==="clip"?p[2]:"";
  if(c){if(!/^[\w-]{3,120}$/.test(c))return null;return {t:"twc",id:c,url:u.href}}
  if(h==="twitch.tv"&&p[0]==="videos"){if(!/^\d{3,15}$/.test(p[1]||""))return null;const tt=u.searchParams.get("t")||"";return {t:"twv",id:p[1],start:vidStart(tt),url:u.href}}
  return null}
 if(h==="streamable.com"){const c=["e","o","s"].includes(p[0])?p[1]:p[0];if(!/^[a-z0-9]{3,16}$/i.test(c||""))return null;return {t:"stream",id:c,url:u.href}}
 const ext=(/\.(mp4|m4v|webm|ogg|ogv)$/i.exec(u.pathname)||[])[1];
 if(ext)return {t:"file",ext:ext.toLowerCase(),url:u.href};
 return null}
const VIDN={yt:"YouTube",vimeo:"Vimeo",twc:"Twitch",twv:"Twitch",stream:"Streamable"};
const vidName=v=>VIDN[v.t]||T("Video file");
const hms=n=>`${Math.floor(n/3600)}h${Math.floor(n%3600/60)}m${n%60}s`;
function vidSrc(v){const par="&parent="+encodeURIComponent(location.hostname||"localhost");
 if(v.t==="yt")return `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1${v.start?"&start="+v.start:""}`;
 if(v.t==="twc")return `https://clips.twitch.tv/embed?clip=${encodeURIComponent(v.id)}${par}&autoplay=true`;
 if(v.t==="twv")return `https://player.twitch.tv/?video=${v.id}${par}&autoplay=true${v.start?"&time="+hms(v.start):""}`;
 if(v.t==="stream")return `https://streamable.com/e/${v.id}?autoplay=1`;
 return `https://player.vimeo.com/video/${v.id}?autoplay=1&dnt=1${v.h?"&h="+v.h:""}`}
function vidBox(v){
 if(v.t==="file")return `<div class="vid"><video controls preload="metadata" playsinline src="${esc(v.url)}"></video></div>`;
 return `<div class="vid"><button type="button" class="vid-load" data-vsrc="${esc(vidSrc(v))}" data-vname="${esc(vidName(v))}"><span class="vid-pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg></span><b>${T("Load {0} video",vidName(v))}</b><small>${T("Only loaded on click. Data is then sent to {0}.",vidName(v))}</small></button></div>`}
// Iframe erst laden, wenn jemand es will (Knopf in vidBox oder Klick auf eine Galerie-Kachel)
function vidLoad(btn){

 const f=document.createElement("iframe");f.src=btn.dataset.vsrc;f.title=btn.dataset.vname+" "+T("Video");
 f.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; web-share");f.allowFullscreen=true;
 f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");f.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox");
 btn.replaceWith(f)}
document.addEventListener("click",e=>{const btn=e.target.closest(".vid-load");if(btn)vidLoad(btn)});
function vidForm(){const el=$("n-vid"),h=$("n-vid-h"),pv=$("n-vid-p"),raw=el.value.trim(),v=parseVid(raw),bad=!!raw&&!v;
 el.classList.toggle("bad",bad);h.classList.toggle("err",bad);
 h.textContent=!raw?T("YouTube, Vimeo, Twitch, Streamable or a video file (.mp4, .webm, .ogg) on your own webspace. Only https links."):bad?T("Invalid link: only https links to YouTube, Vimeo, Twitch, Streamable or video files (.mp4, .webm, .ogg)."):T("Detected: {0}",vidName(v))+(v.start?" · "+T("starts at {0}",Math.floor(v.start/60)+":"+String(v.start%60).padStart(2,"0")):"");
 const key=v?v.url:"";if(pv.dataset.k!==key){pv.dataset.k=key;pv.innerHTML=v?vidBox(v):""}}
$("n-vid").addEventListener("input",vidForm);
// Basic/Advanced: Hat ein Build beide Stufen, schaltet ein Umschalter zwischen ihnen (Rotationen ohne Stufe bleiben immer sichtbar). Auswahl in localStorage "wwm-rlv".
let rlvSel=localStorage.getItem("wwm-rlv")==="a"?"a":"b";
const rlvBoth=b=>["b","a"].every(l=>b.rot.some(r=>rlvOf(r)===l));
const rlvHid=(b,r)=>rlvBoth(b)&&rlvOf(r)&&rlvOf(r)!==rlvSel;
const rotsHtml=b=>{if(!b.rot.length)return `<p class="meta">${T("No rotation entered.")}</p>`;const fi=Math.max(0,b.rot.findIndex(r=>!rlvHid(b,r)));
 return (rlvBoth(b)?`<div class="seg rlv-sw" role="group" aria-label="${esc(T("Rotation level"))}">${["b","a"].map(l=>`<button type="button" data-lv="${l}" class="${l===rlvSel?"on":""}" aria-pressed="${l===rlvSel}">${RLV[l]}</button>`).join("")}</div>`:"")+
 b.rot.map((r,i)=>`<div class="card rcard" data-lv="${rlvOf(r)}" style="margin-bottom:12px"${rlvHid(b,r)?" hidden":""}><div class="row rc-h"><h3 style="margin:0">${esc(r.name)}${rlvB(r)}</h3><div class="rc-r"><div class="dkb-slot"></div><a class="btn pri" href="#trainer" data-tr="${esc(b.id)}|${i}">${T("Practice")}</a></div></div>${i!==fi?"":'<div class="dkb-info"></div>'}<div style="margin-top:14px">${rotView(r.s,b)}</div></div>`).join("")};
document.addEventListener("click",e=>{const t=e.target.closest(".rlv-sw button[data-lv]");if(!t)return;const box=t.closest("#d-rots");rlvSel=t.dataset.lv;localStorage.setItem("wwm-rlv",rlvSel);
 box.querySelectorAll(".rlv-sw button").forEach(x=>{const on=x.dataset.lv===rlvSel;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});
 box.querySelectorAll(".rcard").forEach(c=>c.hidden=!!c.dataset.lv&&c.dataset.lv!==rlvSel);
 const inf=box.querySelector(".dkb-info"),f=box.querySelector(".rcard:not([hidden]) .rc-h");if(inf&&f)f.after(inf)});
const bindTr=r=>r.querySelectorAll("[data-tr]").forEach(a=>a.addEventListener("click",()=>{pick=a.dataset.tr}));
function renderDetail(id){
 const [bid,mode]=String(id).split("/");id=bid;
 const b=all().find(x=>x.id===id);
 if(!b){$("v-detail").innerHTML=`<p>${T("Build not found.")} <a href="#builds">${T("To the list")}</a></p>`;return}
 const mine=canEdit(b);
 markSeen(b);
 const link=/^https:\/\//.test(b.link)?b.link:"",vid=parseVid(b.video);
 const dmode=`<div class="seg dmode" role="tablist">${[["",T("Details")],["/cs",T("Cheatsheet")]].map(([k,l])=>`<a role="tab" href="#build-${esc(b.id)}${k}" class="${(mode==="cs")===!!k?"on":""}" aria-selected="${(mode==="cs")===!!k}">${l}</a>`).join("")}</div>`;
 document.body.classList.toggle("csp",mode==="cs");
 const head=`<div class="dhead"><div class="dh-t"><h1 class="d-ttl">${esc(b.titel)}${favBtn(b,"lg")}</h1><div class="dh-act">${mine&&b.entwurf?`<button type="button" id="d-pub" title="${esc(T("Publish: all members can see the build"))}">${T("Publish")}</button>`:""}${link?`<a class="btn" href="${esc(link)}" target="_blank" rel="noopener" title="${esc(T("Open in build planner"))}"><span>${T("Open in build planner")} </span><b class="pl-s">${T("Planner")} </b>↗</a>`:""}${mine?`<button type="button" id="d-edit" title="${esc(T("Edit build"))}" aria-label="${esc(T("Edit build"))}">${PEN_SVG}</button>${b.owner===user?.id||isAdmin?`<button type="button" id="d-del" class="dng" title="${esc(T("Delete"))}" aria-label="${esc(T("Delete"))}">${BIN_SVG}</button>`:""}`:""}</div></div>
 <div class="dh-meta">${b.entwurf?`<span class="tag ent" title="${esc(T(b.fuer.length?"Draft: only you and the shared members can see this build":"Draft: only you can see this build"))}">${T(b.owner!==user?.id?"Draft · shared with you":b.fuer.length?"Draft · shared":"Draft · only visible to you")}</span>`:""}<span class="meta">${b.quelle==="import"?`<span class="tag imp">Import</span> ${T("Source:")} ${/^https:\/\//.test(b.quelle_url)?`<a href="${esc(b.quelle_url)}" target="_blank" rel="noopener">${esc(new URL(b.quelle_url).hostname)}</a>`:T("external")}`:`<span class="tag aut">${T("by {0}",mpN(b.owner,b.autor))}</span>`} · Patch ${esc(b.patch)}</span>${b.tags.map(x=>`<span class="tag">${esc(x)}</span>`).join("")}</div></div>
 <p class="small" id="d-msg" aria-live="polite"></p>`;
 // Umschalter Details/Cheatsheet steht in beiden Ansichten an derselben Stelle (unter dem Kopf, links)
 if(mode==="cs"){$("v-detail").innerHTML=head+csBar(b,dmode+'<span class="dsep" aria-hidden="true"></span>')+csWith(()=>csHtml(b));bindCs($("v-detail"),b);bindHead(b);return}
 const ps=bPaths(b),mx=ps.length>1;
 const rv=(g,v)=>v?`<div class="rollv">${GICO[g]}<b>${esc(GT(v))}</b></div>`:"",rl={w:rv("wa",b.roll.waffe),a:rv("ruestung",b.roll.ruestung)};
 const gsSide=sd=>{const l=b.sets.filter(x=>SIDE(x.name)===sd);return l.length?l.map(x=>`<div class="sl"><div class="row" style="justify-content:space-between"><b>${ico("set:"+x.name)}${esc(GT(x.name))}</b><span class="badge set">${T(x.teile==2?"2-pc":"4-pc")}</span></div><div class="meta">${setInfo(x.name,x.teile)}</div></div>`).join(""):`<p class="meta">${T("Nothing entered.")}</p>`};
 $("v-detail").innerHTML=`${head}
 <div class="dbar">${dmode}<span class="dsep" aria-hidden="true"></span><div class="dnav" id="dnav" role="navigation" aria-label="${esc(T("Jump to section"))}">${[["ma","Martial Art"],["gs","Gear-Sets"],["iw","Inner Ways"],["ms","Mystic Skills"],["st","Stats"],["rot",T("Rotations")],...(vid?[["vid",T("Video")]]:[]),...(b.tipp?[["tip",T("Explanation")]]:[])].map(([k,l])=>`<button type="button" data-ds="${k}">${l}</button>`).join("")}</div></div>
 <div class="two">
  <div class="card dsec" id="ds-ma" style="grid-column:1/-1"><h3>Martial Art</h3><div class="ma-row">${ps.length?`<div class="path">${pathsB(ps,1)}</div>`:""}${b.waffen.filter(Boolean).map((w,i)=>`<div class="ma-w" title="${esc(i?T("Second weapon"):T("Main weapon"))}">${maI(w)||skI(w,"martial")?`<div class="maw">${maI(w,"mab")||skI(w,"martial")}<b>${esc(GT(w))}</b><span class="meta">${esc(GT(wTyp(w)))}</span></div>`:`<b>${wNm(w)}</b>`}${mx&&W2P[w]?`<div class="path wp">${pathB(W2P[w],1)}</div>`:""}</div>`).join("")}</div></div>
  <div class="card dsec" id="ds-gs"><h3 class="gs-h">${GICO.wa}${T("Weapon / Accessory Sets")}</h3>${gsSide("w")}${b.sets.some(x=>SIDE(x.name)==="b")?`<h3 class="gs-h gs-bow">${GICO.bogen}${T("Bow / Ring Set")}</h3>${gsSide("b")}`:""}</div>
  <div class="card"><h3 class="gs-h">${GICO.ruestung}${T("Armor Sets")}</h3>${gsSide("a")}</div>
  <div class="card dsec" id="ds-iw"><h3>Inner Ways</h3>${slotCards(b.iw,"iw")}</div>
  <div class="card dsec" id="ds-ms"><h3>Mystic Skills</h3>${slotCards(b.ms,"ms")}</div>
  <div class="card dsec" id="ds-st" style="grid-column:1/-1"><h3>Stats</h3>${statView(b.stats,b)}</div>
 </div>
 <h2 class="dsec" id="ds-rot" style="margin-top:32px">${T("Rotations")}</h2>
 <div id="d-rots">${rotsHtml(b)}</div>
 ${vid?`<h2 class="dsec" id="ds-vid" style="margin-top:32px">${T("Video")}</h2><div class="card">${vidBox(vid)}</div>`:""}
 ${b.tipp?`<h2 class="dsec" id="ds-tip" style="margin-top:32px">${T("Explanation")}</h2><div class="card"><p style="white-space:pre-line;margin:0;line-height:1.7">${noteH(b.tipp,b)}</p></div>`:""}
 <div id="d-vg" class="d-vg"></div>`;
 vgBuildBox(b);
 bindTr(document);
 $("dnav").onclick=e=>{const k=e.target.closest("[data-ds]")?.dataset.ds;if(k)dnavPin=k;if(k)$("ds-"+k)?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})};dnavUpd();
 if(b.rot.length)renderDkb(b);
 bindHead(b);
}
function bindHead(b){
 $("d-pub")?.addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;$("d-msg").textContent=T("One moment")+" …";
  const {data:u,error}=await sb.from("builds").update({entwurf:false}).eq("id",b.id).select("id");
  if(error||!u?.length){btn.disabled=false;$("d-msg").textContent=T("Saving failed: ")+(error?error.message:T("This is not your build."));return}
  await bwPublished(b.id);await loadBuilds();renderDetail(location.hash.slice(7))});
 $("d-edit")?.addEventListener("click",async e=>{const btn=e.currentTarget;btn.disabled=true;const n=await lockGet(b.id);btn.disabled=false;if(n){$("d-msg").textContent=lockMsg(n);return}lockStart(b.id);editId=b.id;location.hash="neu"});
 let armed=false;
 $("d-del")?.addEventListener("click",async()=>{
  const btn=$("d-del");if(btn.disabled)return;
  if(!armed){armed=true;btn.classList.add("arm");btn.title=T("Really delete?");btn.setAttribute("aria-label",btn.title);$("d-msg").textContent=T("Really delete?")+" "+T("Click again to delete permanently.");return}
  btn.disabled=true;$("d-msg").textContent=T("One moment")+" …";
  const {data:del,error}=await sb.from("builds").delete().eq("id",b.id).select("id");
  if(error||!del?.length){btn.disabled=false;$("d-msg").textContent=error?T("Delete failed: ")+error.message:T("Delete not allowed: this is not your build.");return}
  await loadBuilds();location.hash="builds";
 });
}
