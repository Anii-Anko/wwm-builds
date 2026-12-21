// tasten.js: Martial Paths, Aktionen, Standardbelegung, Tastatur- und Controller-Profile
const PATHS=["Bellstrike - Bolt","Silkbind - Wings","Bellstrike - Splendor","Bellstrike - Umbra","Bamboocut - Wind","Bamboocut - Dust","Bamboocut - Kite","Bamboocut - Draught","Silkbind - Jade","Silkbind - Deluge","Stonesplit - Might","Stonesplit - Strength"];
const TAGS=["PvE","PvP","DPS","Heal","Tank","Support","Group build","Solo build"];
// Mystic Skill 5–8: Standard Alt+1 bis Alt+4 ist nicht sicher belegt (bitte im Spiel prüfen)
// [id, Name im Spiel, Standard Tastatur, Standard Maus] (Standardbelegung PC laut game8, keyboardista, ofzenandcomputing)
const ACTS=[
["light","Light Attack",null,"Maus links"],
["heavy","Heavy Attack","R",null],
["defense","Defense",null,"Maus rechts"],
["dodge","Dodge/Sprint","SHIFT",null],
["deflect","Deflection","E",null],
["martial","Martial Art Skill","Q",null],
["special","Special Skill","`",null],
["dual","Dual-Weapon Skill","TAB",null],
["execute","Execute / Interact","F",null],
["swap","Switch Weapon","TAB",null],
["quick_swap","Quick Switch Weapon",null,"Mausrad runter"],
["bow","Switch to Bow",null,"Mausrad hoch"],
["mystic_1","Mystic Skill 1","1",null],["mystic_2","Mystic Skill 2","2",null],["mystic_3","Mystic Skill 3","3",null],["mystic_4","Mystic Skill 4","4",null],
["mystic_5","Mystic Skill 5","ALT+1",null],["mystic_6","Mystic Skill 6","ALT+2",null],["mystic_7","Mystic Skill 7","ALT+3",null],["mystic_8","Mystic Skill 8","ALT+4",null],
["still_water","Still Water","1",null],
["lock","Lock",null,"Mausrad-Klick"],
["bow_shoot","Bow and Arrow - Shoot",null,"Maus links"],
["bow_aim","Bow and Arrow - Aiming",null,"Maus rechts"],
["team_1","Select Teammate 1","STRG+1",null],["team_2","Select Teammate 2","STRG+2",null],["team_3","Select Teammate 3","STRG+3",null],["team_4","Select Teammate 4","STRG+4",null],["team_5","Select Teammate 5","STRG+5",null]];
const AN=Object.fromEntries(ACTS.map(a=>[a[0],a[1]]));
// Kurzhinweise zu Aktionen (Tooltip)
const AH={swap:"Weapon switch with effect",quick_swap:"Only switches the weapon, without effect (faster)"};
const ahT=a=>AH[a]?" – "+T(AH[a]):"";
const ANm=a=>GT(AN[a]||a);
// Gruppen nur für die Anzeige in den Einstellungen (Reihenfolge = Anzeige)
const KBG=[["Combat",["light","heavy","defense","dodge","deflect"]],["Skills",["martial","special","dual","mystic_1","mystic_2","mystic_3","mystic_4","mystic_5","mystic_6","mystic_7","mystic_8"]],["Weapon switch",["swap","quick_swap","bow"]],["Target & interaction",["lock","execute"]],["Team",["team_1","team_2","team_3","team_4","team_5"]]];
// In den Einstellungen ausgeblendet (bleiben in ACTS, damit alte Rotationen/Profile weiter funktionieren)
const NOKB=new Set(["still_water","bow_shoot","bow_aim"]);
{const k=new Set(KBG.flatMap(g=>g[1]));const r=ACTS.map(a=>a[0]).filter(a=>!k.has(a)&&!NOKB.has(a));if(r.length)KBG.push(["Other",r])}
const HOLD=400;
// Trainer: Ausführungszeit je Aktion (ms). So lange nach einem richtigen Schritt werden weitere Eingaben ignoriert, wie ingame die Animation.
const CDT={light:250,bow_shoot:250,heavy:400,defense:200,dodge:300,deflect:300,martial:450,special:450,dual:450,execute:350,swap:350,quick_swap:200,bow:250,still_water:400,lock:0,bow_aim:0};
const cdOf=a=>a in CDT?CDT[a]:/^mystic_/.test(a)?500:/^team_/.test(a)?0:250;
const def=()=>Object.fromEntries(ACTS.map(a=>[a[0],{k:null,m:null}]));
const STD=()=>Object.fromEntries(ACTS.map(a=>[a[0],{k:a[2]?{in:a[2],hold:false}:null,m:a[3]?{in:a[3],hold:false}:null}]));
const PL="https://www.wherewindsmeetgame.org/tools/build-planner";

const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// Eigene Belegung = nur geänderte Aktionen (ov). Alles andere kommt aus der Standardbelegung.
// Mehrere Profile: {aktiv, profile:[{id,name,ov}]}; lokal gespeichert und mit dem Konto synchronisiert
const okKP=k=>k&&Array.isArray(k.profile)&&k.profile.length&&k.profile.every(p=>p&&typeof p.id==="string"&&p.ov&&typeof p.ov==="object");
let KP=ls.get("wwm-kbp",null);
if(!okKP(KP)){const old=ls.get("wwm-kb2",{});KP={aktiv:"p1",profile:[{id:"p1",name:T("My bindings"),ov:old&&typeof old==="object"?old:{}}]}}
const curP=()=>KP.profile.find(p=>p.id===KP.aktiv)||KP.profile[0];
let ov=curP().ov;
let kb={};
function effKb(){const st=STD();kb=Object.fromEntries(ACTS.map(([a])=>[a,ov[a]?ov[a]:st[a]]))}
effKb();
// Controller-Belegung (eigene Profile, getrennt von Tastatur): KP.dev "kb"|"pad", KP.pad={aktiv,lay:"xbox"|"ps",profile:[{id,name,ov}]}.
// Werte als Tasten-Tokens der Standard-Gamepad-Belegung (Xbox-Namen), Kombination "LT+A"; ov[a]="" = bewusst frei. In Rotationen/Trainer als "P:LT+A".
const PADB=["A","B","X","Y","LB","RB","LT","RT","BACK","START","LS","RS","UP","DOWN","LEFT","RIGHT"];
const PMOD=["LT","RT","LB","RB"];
// Vorschlag (keine verlässliche Quelle für die offizielle Controller-Belegung des Spiels), änderbar
const PSTDV={light:"X",heavy:"Y",defense:"LB",dodge:"B",deflect:"RB",martial:"RT",special:"LT+RT",dual:"LB+RB",mystic_1:"LT+UP",mystic_2:"LT+RIGHT",mystic_3:"LT+DOWN",mystic_4:"LT+LEFT",mystic_5:"LT+Y",mystic_6:"LT+B",mystic_7:"LT+A",mystic_8:"LT+X",swap:"DOWN",quick_swap:"LEFT",bow:"UP",still_water:"LT+UP",lock:"RS",execute:"A",bow_shoot:"RT",bow_aim:"LT"};
const okPad=g=>g&&Array.isArray(g.profile)&&g.profile.length&&g.profile.every(p=>p&&typeof p.id==="string"&&p.ov&&typeof p.ov==="object");
function padFix(){if(!okPad(KP.pad))KP.pad={aktiv:"g1",lay:"xbox",profile:[{id:"g1",name:T("My controller"),ov:{}}]};if(KP.pad.lay!=="ps")KP.pad.lay="xbox";if(KP.dev!=="pad")KP.dev="kb"}
padFix();
const PAD=()=>KP.dev==="pad",lay=()=>KP.pad.lay;
const curG=()=>KP.pad.profile.find(p=>p.id===KP.pad.aktiv)||KP.pad.profile[0];
const pnorm=v=>{const t=String(v||"").split("+").filter(x=>PADB.includes(x));const m=PMOD.filter(x=>t.includes(x)),o=t.filter(x=>!PMOD.includes(x)).slice(-1);return [...m,...o].join("+")};
let pkb={};
function effPad(){const o=curG().ov;pkb=Object.fromEntries(ACTS.map(([a])=>{const v=a in o?pnorm(o[a]):(PSTDV[a]||"");return [a,v?{in:"P:"+v,hold:false}:null]}))}
effPad();
const isStd=()=>!ACTS.some(([a])=>ov[a]);
const touch=a=>{if(!ov[a])ov[a]=JSON.parse(JSON.stringify(kb[a]));kb[a]=ov[a]};
let builds=[];      // aus der Datenbank
