// spieldaten.js: Spieldaten: Waffen, Sets, Stat-Pools, Substats, Attunement
// Spieldaten (Quelle: wherewindsmeetgame.org Build-Planer)
const G={"paths":[["Bellstrike - Bolt",["Trialedge Spear","Peakwane Spear"],["Sacred Sunderpoint","Fuliang Nocturne","Lucid Judicature","Eternal Spoils"]],["Silkbind - Wings",["Museflow Waist Drum","Willowbend Fan"],["Harmony Song","Blade's Will","Ink and Strings","Zephyr Whispers"]],["Bellstrike - Splendor",["Nameless Sword","Nameless Spear"],["Sword Morph","Battle Anthem","Mountain's Might","Wildfire Spark"]],["Bellstrike - Umbra",["Strategic Sword","Heavenquaker Spear"],["Sword Horizon","Adaptive Steel","Insightful Strike","Wolfchaser's Art"]],["Bamboocut - Wind",["Infernal Twinblades","Mortal Rope Dart"],["Echoes of Oblivion","Breaking Point","Riptide Reflex","Vendetta"]],["Bamboocut - Dust",["Everspring Umbrella","Unfettered Rope Dart"],["Phantom Rally","Light Anew","Song of Tang","Towline Sweep"]],["Bamboocut - Kite",["Heavenwill Gauntlets","Skygrasp Rope Dart"],["Soaring High","Celestial Vigor","Empirical Edge","Sky Gripped"]],["Bamboocut - Draught",["Skystrike Gauntlets","Riven Twinblades"],["Eonpour","Mistwing","Skyspeak","Volutefit"]],["Silkbind - Jade",["Vernal Umbrella","Inkwell Fan"],["Blossom Barrage","Flying Gourds","Star Reacher","Thunderous Bloom"]],["Silkbind - Deluge",["Panacea Fan","Soulshade Umbrella"],["Royal Remedy","Esoteric Revival","Mending Loom","Restoring Blossom"]],["Stonesplit - Might",["Thundercry Blade","Stormbreaker Spear"],["Exquisite Scenery","Art of Resistance","Rock Solid","Trapped Beast"]],["Stonesplit - Strength",["Snowparting Blade","Phalanxbane Blade"],["Frost-Clad Night","Steadfast Devotion","Throat-Piercing Art","Wildfire Surge"]]],"iwAll":["Bitter Seasons","Divine Roulette","Envigorated Warrior","Evasive Charge","Evening Snow","Fivefold Bleed","Fury Harvest","Heart of Fire","Light and Shadow Alike","Moonlit Expanse","Morale Chant","Sandswirl Tail","Seasonal Edge","Shadow Assault","Steadfast Stance","Vital Leech","Wind Beneath Wings"],"mystic":["Blinding Mist","Bursting Nine","Celestial Seize","Cloud Steps","Contortion","Cyclone Spin","Dear Sword","Dragon Head","Dragon's Breath","Drunken Poet","Flaming Meteor","Flute of the Tides","Free Morph","Ghost Bind","Ghostly Steps","Golden Body","Goosy Slide","Guardian Palm","Honking Havoc","Inkwash Splendor","Leaping Toad","Lion's Roar","Meridian Touch","Nightborne Glow","Paired Radiance","Serene Breeze","Snow Lion Form","Soaring Spin","Tai Chi","Talon Strike","Veil of Stillness","Wolflike Frenzy","World to Sword","Yaksha Rush"],"gear":[["Cloudshear","Etherwrath","Frostgleam","Hawkwing","Ivorybloom","Jadeware","Mistwillow","Rainwhisper","Shattered Ridge","Stars Align","Swallowcall","Swaying Heights","Swift Gale","Tiltrim"],["Beyond the Chill","Brimflow","Calmwaters","Eaglerise","Ebonward","Flawless Guardian","Formbend","Honorbound","Jadeclasp","Moonflare","Reinchime","Ripple Step","Shadecrest","Whirlsnow"],["Fletchlodge","Shadowchase","Stringshock"]],"stats":["Min. Physical Attack","Max. Physical Attack","Precision","Critical","Direct Critical","Critical DMG Bonus","Affinity","Direct Affinity","Affinity DMG Bonus"]};
const W2P={};G.paths.forEach(([p,ws])=>ws.forEach(w=>W2P[w]=p));
const RAR={"Legendary":[0,"★"],"Epic":[1,"◆"],"Rare":[2,"●"]};
const rarOf=n=>IWD[n]?RAR[IWD[n][0]]:null;
const rarB=n=>{const r=rarOf(n);return r?` <span class="leg r-${r[0]}">${r[1]} ${esc(GT(IWD[n][0]))}</span>`:""};
// Set-Boni englisch wie im Spiel (Quellen: Ingame-Screenshot, game8.co, altchar.com, whereguildsmeet.org/resources/gear/set-effects; 2er-Basiswerte, steigen mit Ausrüstungsstufe)
const SETS={
"Weapon/Accessory":{
"Jadeware":["Max Physical Attack +1","Casting a Martial Art Skill grants +10% Affinity DMG and +7.5% Direct Affinity Rate against certain targets (targets under control or below 40% Qi)."],
"Hawkwing":["Affinity Rate +0.1%","When your damage triggers Affinity, gain Hawkwing: +2% Physical Attack for 5s, stacking up to 5 times."],
"Cleftpeak":["Min Physical Attack +1","Deflecting or hitting a boss grants +5% HP damage for 5s, and Light/Heavy Attack Varied Combos deal a further +5%."],
"Mistwillow":["Precision Rate +0.1%","Heavy Attacks increase Light Attack and Projectile Skill damage, and vice versa. With both bonuses active, gain Veil of the Willow."],
"Ivorybloom":["Critical Rate +0.1%","At max HP, gain a bonus chance for Critical healing and damage, and Critical effects are increased."],
"Swallowcall":["Min Physical Attack +1","Light Attacks deal extra HP and Physical/Bamboocut damage to targets below 40% Qi or with a Qi Anomaly."],
"Starweave":["Min Physical Attack +1","Hitting 2+ enemies at once or a boss grants +3% Martial Art Skill damage for 5s, up to 5 stacks (max 2 stacks per second). Each hit taken removes 1 stack."],
"Etherwrath":["Min Physical Attack +1","Hits grant +1% all Attack for 8s, up to 5 stacks. A Perfect Dodge instantly grants 5 stacks."],
"Swift Gale":["Max Physical Attack +1","Airborne Heavy Attacks deal +10% damage and knock the target down. Once every 10s."],
"Cloudshear":["Min Physical Attack +1","Applying an Attack Buff Effect to a target also grants +2% all damage and healing bonuses for up to 15s; +6% if the target is yourself (Cloudshear: Wings)."],
"Swaying Heights":["Min Physical Attack +1","+5% damage against targets above 50% HP, +1% per additional 5% HP, up to +10%."],
"Frostgleam":["Max Physical Attack +1","If Primary and Secondary Martial Arts use the same weapon: more HP damage, and Light/Heavy Attack Varied Combos deal more Affinity DMG."],
"Tiltrim":["Min Physical Attack +1","Dealing damage under a Martial Art's Special Enhancement grants stacks that increase all attacks. At 5 stacks, Inebriate-enhanced skills deal bonus HP damage."],
"Rainwhisper":["Precision Rate +9.3% (Lv. 100)","Increases all Critical DMG and healing by 10%, and further increases them by 15% when you have an HP shield applied by yourself."],
"Shattered Ridge":["Min Physical Attack +1","Hitting a boss or player grants stacking +1% HP DMG, up to 5 stacks. A successful Deflect instantly grants 5 stacks."],
"Stars Align":["Min Physical Attack +1","Hitting multiple enemies or a boss/player grants stacking Martial Art Skill damage, with bonus damage at range."]},
"Armor":{
"Beyond the Chill":["Max HP +40","After 10s in combat without taking damage, the next hit and damage within 2s is reduced by 40%."],
"Brimflow":["Physical Defense +1","Taking damage under a Martial Art's Special Enhancement grants stacks that reduce all damage taken for 5s. At 5 stacks, Critical and Affinity DMG taken are also reduced."],
"Calmwaters":["Physical Defense +1","A Perfect Dodge has a 50% chance to restore 10 Endurance and HP, with extra HP at low health."],
"Eaglerise":["Physical Defense +1","Damage over time or healing grants stacks that reduce damage taken by 1.2% (up to 5). At max stacks, gain Eagle Guard: the next hit is reduced by 90% (halved vs. bosses). Once every 30s."],
"Ebonward":["Physical Defense +1","Tenacity reduces HP damage taken, and hits taken under Tenacity grant stacking Critical and Affinity damage reduction."],
"Flawless Guardian":["Physical Defense +1","Damage taken reduced by 5%. Below 60% HP, an extra 1% per 10% HP lost, stacking up to 5 times."],
"Formbend":["Physical Defense +1","Shield duration +2s. Above 85% Qi or with a Qi immunity shield, HP damage taken is reduced by 20%."],
"Honorbound":["Physical Defense +1","A Perfect Dodge grants Honorbound for 5s, reducing HP, Critical and Affinity damage taken. Once every 10s."],
"Jadeclasp":["Max HP +40","Moving more than 6m within 1s grants HP and Qi damage reduction for 5s. Once every 20s."],
"Moonflare":["Max HP +40","Attacking while defending has a 30% chance to create a shield (10% Max HP, 20s); if a shield exists, restore 2% HP instead. Once every 60s."],
"Reinchime":["Physical Defense +1","Applying an Attack Buff Effect to a target grants +2% all DMG Reduction for 5s; +6% if the target is yourself (Reinchime: Wings)."],
"Ripple Step":["Max HP +40","A successful Deflection reduces all damage taken by 20% for 2s, stacking up to 3 times."],
"Shadecrest":["Physical Defense +1","If Primary and Secondary Martial Arts use the same weapon, HP damage taken is reduced; casting a Dual-Weapon Skill grants Shadecrest for 5s."],
"Whirlsnow":["Physical Defense +1","Losing over 40% Max HP in one hit or falling below 20% HP makes your next heal within 5s restore an extra 25% Max HP. Once every 60s."]},
"Bow/Ring":{"Fletchlodge":["Precision Rate +4.0%",""],"Shadowchase":["Affinity Rate +2.2%",""],"Stringshock":["Critical Rate",""]}};
// Alte Set-Namen (vor Ingame-Abgleich 14.12.) -> Ingame-Name; gespeicherte Builds werden beim Lesen umgeschrieben
const SETALIAS={"Flawless Defense":"Flawless Guardian","Jade Embrace":"Jadeclasp","Obsidian Armor":"Ebonward","Agile Steps":"Ripple Step"};
const setName=n=>SETALIAS[n]||n;
const SETCAT={};Object.entries(SETS).forEach(([c,o])=>Object.keys(o).forEach(n=>SETCAT[n]=c));
const setInfo=(n,t)=>{const b=SETS[SETCAT[n]]?.[n];if(!b)return `<span class="sb">${T("Bonus not entered yet.")}</span>`;return `<span class="sb"><b>${T("2-pc")}</b> ${esc(GT(b[0]))}</span>`+(t==4?`<span class="sb"><b>${T("4-pc")}</b> ${esc(GT(b[1]))}</span>`:"")};
// Stat-Pools (Quelle: Initial- und Tuning-Pools der Spieldaten über whereguildsmeet.org /gear + /gear-tuning/pools, Gear ab Lv. 96, geprüft 16.12.; Matrix: Projektdateien wwm-builds/substat-matrix.md).
// Weapon: keine Familien-Attack (nur Trial-Waffen), kein Boss/PvP/Mystic/All MA. Accessory (Pendant, Disc) & Armor (Helm, Armor, Bracers, Greaves): keine Formless Attack, keine Waffen-Boosts.
// Spezialzeile: Waffe = Waffen-Boost, Accessory/Armor = All Martial Arts/All Mystic/Area bzw. Single-Target Mystic (Lv. 96–105)/Boss/PvP. Penetration & Co. kommen nicht aus Tuning (Attunement/Sets).
const STATGROUPS=[
 ["Weapon, Accessory & Armor",["Min Physical Attack","Max Physical Attack","Precision Rate","Critical Rate","Affinity Rate","Power","Agility","Momentum","Body","Defense","Max HP","Physical Defense"]],
 ["Weapon only",["Min Formless Attack","Max Formless Attack","Sword DMG Boost","Spear DMG Boost","Mo Blade DMG Boost","Dual Blades DMG Boost","Art of Rope Dart DMG Boost","Art of Fan Boost","Art of Umbrella Boost","Art of Heng Blade DMG Boost","Gauntlets Martial Art DMG Boost","Waist Drum Martial Art DMG Boost"]],
 ["Accessory & Armor only",["Min Bellstrike Attack","Max Bellstrike Attack","Min Stonesplit Attack","Max Stonesplit Attack","Min Silkbind Attack","Max Silkbind Attack","Min Bamboocut Attack","Max Bamboocut Attack","All Martial Arts Boost","All Mystic Skill DMG Boost","Area Mystic Skill DMG Boost","Single-Target Mystic Skill DMG Bonus","Boss DMG Bonus","Boost Vs. Player Units"]],
 ["Bow & Ring only",["Bow Base DMG Boost","Bow Weak Point DMG Boost","Bow-drawing Speed Up","Max Shooting Charge Duration Increase","Arrow Flight Speed Boost","Arrow Max Flight Duration Boost","Still Waters Unit Cost Down","Still Waters Max Duration Up","Still Waters Slow Percentage Up","Airborne Falling Speed Down","Support Aim Range Up"]],
 ["Attunement & other values",["Physical Penetration","Formless Penetration","Bellstrike Penetration","Stonesplit Penetration","Silkbind Penetration","Bamboocut Penetration","Attribute Attack Penetration","Physical Resistance","Direct Critical Rate","Direct Affinity Rate","Critical DMG Bonus","Affinity DMG Bonus","Physical DMG Bonus","Attribute Attack","Physical DMG Reduction","Attribute Healing","Critical Healing Bonus","Physical Healing Bonus"]],
 ["Older gear tiers (below Lv. 96)",["Light Attack DMG Boost","Heavy Attack DMG Boost","Airborne Light Attack DMG Boost","Jump Strike DMG Bonus","Dual-Weapon Skill DMG Boost","Execution DMG Boost","Dash DMG Boost","Fan DMG Boost","Fan Healing Boost","Art of Umbrella DMG Boost","Art of Umbrella Healing Boost","Area Debuff Mystic Skill DMG Boost","Area DMG Mystic Skill DMG Boost","Single-target Control Mystic Skill DMG Boost","Single-target Burst Mystic Skill DMG Boost"]]];
const GSVG={w:'<path d="M20 4l-1 4.5-8.2 8.2-3.5-3.5L15.5 5zM5.8 12.2l6 6M8.2 15.8L4.6 19.4"/><circle cx="4" cy="20" r=".9"/>',a:'<path d="M12 3a2.6 2.6 0 0 1 0 5.2A2.6 2.6 0 0 1 12 3zM12 8.2v1.3"/><circle cx="12" cy="15" r="5.2"/><circle cx="12" cy="15" r="1.8"/>',r:'<path d="M8.5 3.5L12 5.5l3.5-2 4 2.5-1.5 4.5.5 9.5H6.5l.5-9.5L5.5 6zM12 5.5V20M7 13h10"/>',b:'<path d="M7 3c4 .8 10 4 10 9s-6 8.2-10 9"/><path d="M7 3v18"/><path d="M3 12h17M17.5 10 20 12l-2.5 2"/>'};
const gIco=(keys,label)=>`<span class="gi" role="img" aria-label="${esc(GT(label))}" title="${esc(GT(label))}">${keys.map(k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${GSVG[k]}</svg>`).join("")}</span>`;
const GICO={waffe:gIco(["w"],"Weapon"),schmuck:gIco(["a"],"Accessory (Pendant, Disc)"),ruestung:gIco(["r"],"Armor"),wa:gIco(["w","a"],"Weapon/Accessory"),bogen:gIco(["b"],"Bow/Ring")};
document.querySelectorAll(".setcol-h[data-g]").forEach(h=>h.insertAdjacentHTML("afterbegin",GICO[h.dataset.g]));
const STATPOOL=[...new Set(STATGROUPS.flatMap(g=>g[1]))];
// Substats je Waffe (Where Builds Meet, data/gear.json: baseAffixes/additionalAffixes + universalAdditionalAffixes, geprüft 20.12.):
// Body, Max HP, Precision, Momentum, Agility usw. können bei jedem Build rollen (Waffe, Schmuck oder Rüstung) -> keine Einschränkung.
// Einschränkung nur, wo der Wert sonst nichts bringt: Waffen-Boosts nur für den eigenen Waffentyp, <Familie> Attack/Penetration nur passende Familie.
const WBOOST={"Sword":["Sword DMG Boost"],"Spear":["Spear DMG Boost"],"Mo Blade":["Mo Blade DMG Boost"],"Dual Blades":["Dual Blades DMG Boost"],"Rope Dart":["Art of Rope Dart DMG Boost"],"Fan":["Art of Fan Boost","Fan DMG Boost","Fan Healing Boost"],"Umbrella":["Art of Umbrella Boost","Art of Umbrella DMG Boost","Art of Umbrella Healing Boost"],"Heng Blade":["Art of Heng Blade DMG Boost"],"Gauntlets":["Gauntlets Martial Art DMG Boost"],"Waist Drum":["Waist Drum Martial Art DMG Boost"]};
const BOOSTSTAT=new Set(Object.values(WBOOST).flat());
function statFits(n,w){const p=W2P[w]||"",fam=p.split(" - ")[0];
 if(BOOSTSTAT.has(n))return (WBOOST[WEAP[w]?.[0]]||[]).includes(n);
 const m=n.match(/^(?:Min |Max )?(Bellstrike|Stonesplit|Silkbind|Bamboocut) (?:Attack|Penetration)$/);if(m)return m[1]===fam;
 return true}
// Waffen-Boost (z. B. Mo Blade DMG Boost) rollt nur auf der passenden Waffe: Hinweis „nur auf <Waffe>“
const stOnly=(v,b)=>{if(!BOOSTSTAT.has(v))return "";const w=(b.waffen||[]).find(w=>(WBOOST[WEAP[w]?.[0]]||[]).includes(v));return w?`<span class="sto" title="${esc(T("This boost can only roll on this weapon"))}">${esc(T("only on {0}",GT(w)))}</span>`:""};
const stBadO=(v,b)=>stBad(v,b)||stOnly(v,b);
const stBad=(v,b)=>{const ws=(b.waffen||[]).filter(w=>W2P[w]);return STATPOOL.includes(v)&&!statOk(v,ws)?`<span class="stx" title="${esc(T("Cannot roll on these weapons or has no effect"))}">${T("doesn’t fit the weapon")}</span>`:""};
const statWs=()=>[$("n-w1").value,$("n-w2").value].filter(w=>W2P[w]);
const statOk=(n,ws)=>!ws.length||ws.some(w=>statFits(n,w));
// Special-Zeile (Tab „Special“ im Formular): nur Stats der Spezialzeile, also Accessory/Armor-Spezialstats und die Waffen-Boosts ab Lv. 96 (passend zu den Waffen)
const SPECIALSTATS=new Set(["All Martial Arts Boost","All Mystic Skill DMG Boost","Area Mystic Skill DMG Boost","Single-Target Mystic Skill DMG Bonus","Boss DMG Bonus","Boost Vs. Player Units",...STATGROUPS.find(g=>g[0]==="Weapon only")[1].filter(n=>BOOSTSTAT.has(n))]);
const statOpts=(sel,ph,ws=[],only=null)=>{const ok=n=>statOk(n,ws)&&(!only||only.has(n));const bad=sel&&(!STATPOOL.includes(sel)||!ok(sel));return opt("",ph,!sel)+(bad?`<optgroup label="${esc(T("Saved"))}" data-saved>${opt(sel,GT(sel)+(STATPOOL.includes(sel)?" ("+T(only&&!only.has(sel)?"not a special stat":"doesn’t fit the weapon")+")":""),true)}</optgroup>`:"")+STATGROUPS.map(([g,a])=>[g,a.filter(ok)]).filter(g=>g[1].length).map(([g,a])=>`<optgroup label="${esc(T(g))}">${a.map(n=>opt(n,n,n===sel)).join("")}</optgroup>`).join("")};
const STATCATS=[["liste","Good",STATPOOL],["nicht","Avoid",STATPOOL]];
// Stats normalisieren: neues Format {liste,nicht}; altes {waffe,schmuck,ruestung,bogen,nicht} oder Array wird zusammengeführt (ohne Duplikate, Reihenfolge Weapon, Accessory, Armor)
// Zielwerte je Stat (optional): ziel = {"Stat-Name":{w:"75",e:"%"|"",m:"min"|"max"|""}}; nur für Stats in der Liste
const PCTSTAT=n=>/Rate|Bonus|Boost|Reduction|Vs\. Player|Speed|Increase| Up$| Down$/.test(n);
const normZiel=(z,l)=>{const o={};if(!z||typeof z!=="object")return o;for(const n of l){const t=z[n];if(!t)continue;const w=String(t.w??"").trim().replace(",",".").slice(0,12),m=["min","max"].includes(t.m)?t.m:"";if(w===""||isNaN(+w))continue;o[n]={w,e:t.e==="%"?"%":"",m}}return o};
// Substat Special: special = [{n:"Stat",t:""}] (nur Stats der Spezialzeile, SPECIALSTATS; die frühere Notiz t wird nicht mehr bearbeitet oder angezeigt)
const normSpecial=a=>(Array.isArray(a)?a:[]).filter(t=>t&&typeof t.n==="string"&&t.n.trim()).map(t=>({n:t.n.trim().slice(0,80),t:String(t.t||"").trim().slice(0,200)})).slice(0,30);
// Substat Breakpoints (eigener Reiter, unabhängig von der Priorität): werte = [{n:"Stat",w:"75",e:"%"|"",m:"min"|"max"|"bis"|"",b:"80" (nur bei m="bis": Bereich w–b)}]; alte Zielwerte (ziel) werden beim Lesen übernommen
const normWerte=a=>{const o=[],seen=new Set();for(const t of Array.isArray(a)?a:[]){if(!t||typeof t.n!=="string")continue;const n=t.n.trim().slice(0,80),w=String(t.w??"").trim().replace(",",".").slice(0,12);if(!n||seen.has(n)||w===""||isNaN(+w))continue;seen.add(n);const x={n,w,e:t.e==="%"?"%":"",m:["min","max","bis"].includes(t.m)?t.m:""};if(x.m==="bis"){const b=String(t.b??"").trim().replace(",",".").slice(0,12);if(b===""||isNaN(+b))x.m="";else if(+b<+w){x.b=w;x.w=b}else x.b=b}o.push(x)}return o};
// Affixe mit Anzahl (wie viele Teile die Substat tragen): affixe = [{n:"Stat",x:12}]; sind welche eingetragen, ersetzen sie in der Build-Ansicht Good/Avoid
const normAffixe=a=>{const o=[],seen=new Set();for(const t of Array.isArray(a)?a:[]){if(!t||typeof t.n!=="string")continue;const n=t.n.trim().slice(0,80),x=Math.round(+t.x);if(!n||seen.has(n)||!(x>=1&&x<=99))continue;seen.add(n);o.push({n,x})}return o.slice(0,30)};
const normStats=x=>{const u=a=>[...new Set((a||[]).filter(Boolean))];if(Array.isArray(x))return {liste:u(x),nicht:[],werte:[],special:[],affixe:[]};x=x||{};const l=Array.isArray(x.liste)?u(x.liste):u([].concat(x.waffe||[],x.schmuck||[],x.ruestung||[],x.bogen||[]));const z=normZiel(x.ziel,l);return {liste:l,nicht:u(x.nicht),special:normSpecial(x.special),affixe:normAffixe(x.affixe),werte:normWerte(Array.isArray(x.werte)?x.werte:l.filter(n=>z[n]).map(n=>({n,...z[n]})))}};
// Build-Ansicht: Affixe (ersetzen Good/Avoid) / Substat Breakpoints / Special / Good / Avoid als Spalten nebeneinander (schmal: untereinander); leere Bereiche entfallen. Formular behält Reiter.
const affSum=st=>(st.affixe||[]).reduce((s,t)=>s+t.x,0);
const statView=(st,b)=>{const vs=b&&b.var&&b.var.length?b.var:[{name:"",affixe:st.affixe,ausr:b&&b.ausr}],afs=vs.map(varAff),mv=vs.length>1;st={...st,affixe:afs[0]};const ro=(b&&b.roll)||{},at=[["wa",ro.waffe],["ruestung",ro.ruestung]].filter(x=>x[1]),hat=at.length;const hf=afs.some(a=>a.length),hp=0,ha=0,hb=st.werte.length,hs=0;// Good/Avoid und Special werden nicht mehr angezeigt (Daten bleiben gespeichert)
if(!hat&&!hf&&!hp&&!ha&&!hb&&!hs)return `<p class="meta">${T("Nothing entered.")}</p>`;const col=(k,n,c,h)=>`<section class="svcol sv-${k}"><h4>${n}${c?` <span class="svc">${c}</span>`:""}</h4>${h}</section>`;
 const pp=`<ul class="stats-l good">${st.liste.map(v=>`<li>${esc(GT(v))}${stBadO(v,b)}</li>`).join("")}</ul>`,pa=`<ul class="stats-l nope">${st.nicht.map(v=>`<li>${esc(GT(v))}</li>`).join("")}</ul>`;
 const pb=`<table class="sw-t"><tbody>${st.werte.map(t=>`<tr><td>${esc(GT(t.n))}${stBadO(t.n,b)}</td><td>${zielTxt(t)}</td></tr>`).join("")}</tbody></table>`;
 const ps=`<table class="sw-t"><tbody>${st.special.map(t=>`<tr><td><b>${esc(GT(t.n))}</b>${stBadO(t.n,b)}</td></tr>`).join("")}</tbody></table>`;
 const pf=(mv?varSw(vs):"")+afs.map((af,i)=>`<div class="vx" data-vx="${i}"${i!==varEmpf(vs)?" hidden":""}>${mv?`<p class="small vx-sum">${T("{0} total",af.reduce((s,t)=>s+t.x,0))}</p>`:""}<table class="sw-t"><tbody>${af.map(t=>`<tr><td class="afx">${t.x}×</td><td>${esc(GT(t.n))}${stBadO(t.n,b)}</td></tr>`).join("")}</tbody></table></div>`).join("");
 const pat=`<table class="sw-t"><tbody>${at.map(([g,v])=>`<tr><td class="att-i">${GICO[g]}</td><td>${esc(GT(v))}</td></tr>`).join("")}</tbody></table>`;
 const fr=[hat&&"minmax(0,1fr)",hf&&"minmax(0,1fr)",hb&&"minmax(0,1fr)",hp&&"minmax(0,1fr)",ha&&"minmax(0,1fr)",hs&&"minmax(0,1fr)"].filter(Boolean).join(" ");
 return `<div class="svcols" style="--svt:${fr}">${hat?col("att","Attunement","",pat):""}${hf?col("afx",T("Affixes"),mv?"":T("{0} total",affSum(st)),pf):""}${hb?col("bp","Breakpoints",hb,pb):""}${hs?col("sp","Special",hs,ps):""}${hp?col("good",T("Good"),hp,pp):""}${ha?col("avoid",T("Avoid"),ha,pa):""}</div>`};
// Reiter-Umschaltung für Stats (Formular)
document.addEventListener("click",e=>{const b=e.target.closest(".sv-tabs [data-sv]");if(!b)return;const box=b.closest(".sv-tabs").parentElement;box.querySelectorAll(":scope > .sv-tabs [data-sv]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});box.querySelectorAll(":scope > .sv-p").forEach(p=>p.hidden=p.dataset.sv!==b.dataset.sv)});
const zielTxt=t=>{if(!t)return "";const f=v=>LANG==="de"?String(v).replace(".",","):String(v);if(t.m==="bis")return `<span class="sz">${esc(f(t.w)+"–"+f(t.b)+t.e)}</span>`;return `<span class="sz">${esc(f(t.w)+t.e)}</span>${t.m?`<span class="szm ${t.m}">${t.m==="min"?"Min":"Max"}</span>`:""}`};
// Attunement (letzter Wert) – abhängig von den gewählten Waffen.
// Quellen: thegamer.com (General Attunement: Physical Penetration/Resistance + Penetration je Attributtyp), eog.gg und wherewindsmeetgame.org Build-Guides
// (Weapon/Disc/Pendant: Physical bzw. Attributs-Penetration; Armor: "<Waffe> Charged Skill DMG Boost"). Stand 14.12.2026.
// Weapon/Accessory: allgemein + Penetration des Attributtyps der Waffe (Martial Path-Familie, z. B. Bellstrike).
const ATT_W_ALL=["Physical Penetration","Physical Resistance","Formless Penetration"];
const ATT_W_FAM=["Bellstrike","Bamboocut","Silkbind","Stonesplit"];
// Armor: je Waffe die Skill-DMG-Boosts, dazu waffeneigene Sonderwerte; allgemein gültige am Ende.
const ATT_A_EXTRA={"Panacea Fan":["Panacea Fan Martial Art Skill Healing Boost","Panacea Fan Special Skill Healing Boost"],"Mortal Rope Dart":["Mortal Rope Dart Rodent DMG Boost"]};
const ATT_A_ALL=["Boss DMG Boost","Bleeding DMG Boost","All Martial Arts DMG Boost"];
const attFam=w=>(W2P[w]||"").split(" - ")[0];
const attW=w=>ATT_W_FAM.includes(attFam(w))?[attFam(w)+" Penetration"]:[];
const attA=w=>[w+" Charged Skill DMG Boost",w+" Martial Art Skill DMG Boost",w+" Special Skill DMG Boost",...(ATT_A_EXTRA[w]||[])];
const ALLW=G.paths.flatMap(p=>p[1]);
const ROLLW=[...ATT_W_ALL,...ATT_W_FAM.map(f=>f+" Penetration")];
const ROLLA=[...ALLW.flatMap(attA),...ATT_A_ALL];
// Gruppen [Label, Werte] für das Dropdown; ohne Waffen: alles
function attGroups(side,ws){ws=[...new Set(ws.filter(Boolean))];
 if(side==="w"){if(!ws.length)return [[T("General"),ATT_W_ALL],[T("Attribute type"),ATT_W_FAM.map(f=>f+" Penetration")]];
  const fam=[...new Set(ws.flatMap(attW))];return [[T("General"),ATT_W_ALL]].concat(fam.length?[[T("Matching the weapon"),fam]]:[])}
 return (ws.length?ws:ALLW).map(w=>[GT(w),attA(w)]).concat([[T("General"),ATT_A_ALL]])}
const PATCHES=["2.4","2.3","2.2","2.1","2.0"];
// Anzeige-Text von Optionen: Spielbegriffe über GT (Wert bleibt der englische Schlüssel)
const opt=(v,t,sel)=>`<option value="${esc(v)}"${sel?" selected":""}>${esc(GT(t??v))}</option>`;
const weaponOpts=sel=>opt("",T("Choose weapon"),!sel)+G.paths.map(([p,ws])=>`<optgroup label="${esc(GT(p))}">${ws.map(w=>opt(w,w,w===sel)).join("")}</optgroup>`).join("");
const iwOpts=sel=>opt("",T("Choose Inner Way"),!sel)+`<optgroup label="${esc(GT("Universal"))}">${G.iwAll.map(n=>opt(n,rarOf(n)?.[0]===0?GT(n)+" ★":n,n===sel)).join("")}</optgroup>`+G.paths.map(([p,,iw])=>`<optgroup label="${esc(GT(p))}">${iw.map(n=>opt(n,rarOf(n)?.[0]===0?GT(n)+" ★":n,n===sel)).join("")}</optgroup>`).join("");
const msOpts=sel=>opt("",T("Choose Mystic Skill"),!sel)+G.mystic.map(n=>opt(n,n,n===sel)).join("");
const listOpts=(arr,ph,sel)=>opt("",ph,!sel)+arr.map(n=>opt(n,n,n===sel)).join("");
const actOpts=()=>ACTS.filter(a=>!a[0].startsWith("team_")).concat(ACTS.filter(a=>a[0].startsWith("team_"))).map(([a,n])=>opt(a,n)).join("");

// Ausrüstung je Teil (optional): ausr = [{s:"lw"|…, sub:[{n:"Stat",w:"85.164"}], att:{n:"Attunement",w:"12.8"}}]; Werte als Text. (d.gear ist das alte Set-Format, daher eigener Schlüssel)
const GSLOTS=[["lw","Left Weapon"],["rw","Right Weapon"],["helmet","Helmet"],["chest","Chestpiece"],["disc","Disc"],["pendant","Pendant"],["greaves","Greaves"],["bracer","Bracer"]];
const GSUBN=5;
const gv=v=>String(v??"").trim().slice(0,16);
const normAusr=a=>{const by={};for(const t of Array.isArray(a)?a:[]){if(!t||!GSLOTS.some(g=>g[0]===t.s)||by[t.s])continue;const sub=(Array.isArray(t.sub)?t.sub:[]).filter(x=>x&&typeof x.n==="string"&&x.n.trim()).slice(0,GSUBN+1).map(x=>({n:x.n.trim().slice(0,80),w:gv(x.w)}));const an=t.att&&typeof t.att.n==="string"?t.att.n.trim().slice(0,80):"";if(!sub.length&&!an)continue;by[t.s]={s:t.s,sub,...(an?{att:{n:an,w:gv(t.att.w)}}:{})}}return GSLOTS.map(g=>by[g[0]]).filter(Boolean)};
// Affixe aus der Ausrüstung zählen (sortiert nach Anzahl)
// Affix-Varianten (z. B. Min / Max): daten.varianten=[{name,affixe,ausr}] ab 2 Varianten; Variante 1 steht zusätzlich in stats.affixe und ausr (älteres Format)
const VARMAX=6;
const normVar=(d,st,au)=>{const v=(Array.isArray(d.varianten)?d.varianten:[]).filter(x=>x&&typeof x==="object").slice(0,VARMAX).map(x=>({name:String(x.name||"").trim().slice(0,30),affixe:normAffixe(x.affixe),ausr:normAusr(x.ausr),...(x.empf===true?{empf:true}:{})}));let e=false;v.forEach(x=>{if(x.empf&&e)delete x.empf;else if(x.empf)e=true});return v.length>1?v:[{name:"",affixe:st.affixe,ausr:au}]};
// Empfohlene Variante (vom Autor markiert): wird in der Ansicht vorausgewählt und mit ★ gekennzeichnet
const varEmpf=vs=>Math.max(0,vs.findIndex(v=>v&&v.empf));
const varStar=v=>v&&v.empf?` <span class="v-rec" title="${esc(T("Recommended"))}" aria-label="${esc(T("Recommended"))}">★</span>`:"";
// Affixe: die selbst gewählte Liste zählt; nur wenn sie leer ist, aus der Beispiel-Ausrüstung zählen
const varAff=v=>(v.affixe||[]).length?v.affixe:ausrAffixe(v.ausr);
const varNm=(v,i)=>v.name||T("Variant {0}",i+1);
const varSw=vs=>{const e=varEmpf(vs);return `<div class="seg vsw" role="tablist" aria-label="${esc(T("Affix variants"))}">${vs.map((v,i)=>`<button type="button" role="tab" data-vi="${i}"${i!==e?"":' class="on"'} aria-selected="${i===e}">${esc(varNm(v,i))}${varStar(v)}</button>`).join("")}</div>`};
// Umschalten in der Build-Ansicht: Affixe und Ausrüstung wechseln gemeinsam
document.addEventListener("click",e=>{const t=e.target.closest(".vsw [data-vi]");if(!t)return;const i=t.dataset.vi;document.querySelectorAll(".vsw [data-vi]").forEach(x=>{const on=x.dataset.vi===i;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});document.querySelectorAll(".vx[data-vx]").forEach(x=>x.hidden=x.dataset.vx!==i)});
const ausrAffixe=a=>{const c=new Map();for(const t of a||[])for(const x of t.sub)c.set(x.n,(c.get(x.n)||0)+1);return [...c].map(([n,x])=>({n,x})).sort((p,q)=>q.x-p.x)};
const fromRow=r=>{const d=r.daten||{},st=normStats(d.stats),vr=normVar(d,st,normAusr(d.ausr));st.affixe=vr[0].affixe;return {id:r.id,quelle:r.quelle||"user",quelle_url:d.quelle_url||"",owner:r.owner,titel:r.titel,autor:r.autor,path:r.martial_path,tags:r.tags||[],patch:r.patch||"",link:d.link||"",waffen:d.waffen||["",""],iw:d.iw||[],ms:d.ms||[],sets:(d.sets||(d.gear||[]).filter(Boolean).map(n=>({name:n,teile:4}))).map(x=>({...x,name:setName(x.name)})),stats:st,ausr:vr[0].ausr,var:vr,rot:d.rot||[],roll:d.roll||{},tipp:d.tipp||"",video:typeof d.video==="string"?d.video:"",kb:okBkb(d.kb)?{name:String(d.kb.name||T("Bindings")).slice(0,40),ov:d.kb.ov}:null,geaendert:r.geaendert_am,erstellt:r.erstellt_am,entwurf:!!r.entwurf,fuer:Array.isArray(r.entwurf_fuer)?r.entwurf_fuer:[]}};
// Empfohlene Tastaturbelegung im Build: daten.kb={name,ov} (ov = nur Abweichungen von der Standardbelegung)
const okBkb=k=>!!(k&&typeof k==="object"&&k.ov&&typeof k.ov==="object"&&!Array.isArray(k.ov));
// Build-Ansicht: Ausrüstung je Teil, ausklappbar
const ausrView=b=>{const vs=b.var&&b.var.length?b.var:[{name:"",ausr:b.ausr||[]}];if(!vs.some(v=>v.ausr.length))return "";const mv=vs.length>1,nm=k=>T((GSLOTS.find(g=>g[0]===k)||[,k])[1]);
 const g=a=>`<div class="ausr-g">${a.map(t=>`<section class="svcol ausr-p"><h4>${esc(nm(t.s))}</h4><table class="sw-t"><tbody>${t.sub.map(x=>`<tr><td>${esc(GT(x.n))}${stBad(x.n,b)}</td><td class="afx">${esc(x.w)}</td></tr>`).join("")}</tbody></table>${t.att?`<p class="meta ausr-at">Attunement</p><table class="sw-t"><tbody><tr><td>${esc(GT(t.att.n))}</td><td class="afx">${esc(t.att.w)}</td></tr></tbody></table>`:""}</section>`).join("")}</div>`;
 return `<details class="card dsec ausr" id="ds-gear" style="grid-column:1/-1"><summary><h3>${T("Equipped gear")}${mv?"":` <span class="svc">${vs[0].ausr.length}</span>`}</h3></summary><p class="small ausr-hint">${T("Example of how the affixes can be spread across the gear pieces.")}</p>${mv?varSw(vs):""}${vs.map((v,i)=>`<div class="vx" data-vx="${i}"${i!==varEmpf(vs)?" hidden":""}>${v.ausr.length?g(v.ausr):`<p class="meta">${T("Nothing entered.")}</p>`}</div>`).join("")}</details>`};
