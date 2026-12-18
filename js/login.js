// login.js: Hell/Dunkel, Login, Online-Anzeige, Mitgliedsprüfung, Zugangsseite
// Hell/Dunkel
const THM_SVG=d=>`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function thmIcon(){$("thm").innerHTML=document.documentElement.dataset.theme==="light"?THM_SVG('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/>'):THM_SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>')}
$("thm").addEventListener("click",()=>{const n=document.documentElement.dataset.theme==="light"?"dark":"light";document.documentElement.dataset.theme=n;try{localStorage.setItem("wwm-theme",n)}catch(x){}thmIcon()});
matchMedia("(prefers-color-scheme: light)").addEventListener("change",e=>{let t=null;try{t=localStorage.getItem("wwm-theme")}catch(x){}if(!t||t==="auto"){document.documentElement.dataset.theme=e.matches?"light":"dark";thmIcon()}});
thmIcon();
// Login
const login=()=>{if(!sb)return;try{if(/^#(s\/|build-)/.test(location.hash))sessionStorage.setItem("wwm-next",location.hash)}catch(x){}return sb.auth.signInWithOAuth({provider:"discord",options:{scopes:"identify guilds",redirectTo:location.origin+location.pathname}})};
const logout=async()=>{await stopOnline();await stopLive();await sb.auth.signOut()};
// Wer gerade aktiv ist: Supabase Realtime Presence auf einem privaten Kanal (nur Mitglieder, nichts wird gespeichert)
let onCh=null,onList=[],onErr="",onOk=false;
async function startOnline(){
 if(onCh||!sb||!user||!member)return;
 try{await sb.realtime.setAuth()}catch(e){}
 onCh=sb.channel("online",{config:{private:true,presence:{key:user.id}}});
 onCh.on("presence",{event:"sync"},()=>{const st=onCh.presenceState();onList=Object.entries(st).filter(([k,v])=>v[0]).map(([k,v])=>({...v[0],id:k})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));drawOnline()});
 onCh.subscribe(async(s,err)=>{
  if(s==="SUBSCRIBED"){onOk=true;onErr="";await onCh.track({name:dname||T("Member"),avatar:user.user_metadata?.avatar_url||""})}
  else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"){onOk=false;onErr=(err&&err.message)||s;console.warn("Online-Status:",s,err)}
  drawOnline()});
}
async function stopOnline(){if(onCh){try{await sb.removeChannel(onCh)}catch(e){}onCh=null;onList=[];onOk=false}}
function drawOnline(){const n=$("onl-n"),l=$("onl-l");if(!n||!l)return;
 if(onErr){n.textContent="?";l.innerHTML=`<li>${T("Online status not available")} (${esc(onErr)}). ${T("Reload the page.")}</li>`;return}
 if(!onOk){n.textContent="…";l.innerHTML=`<li>${T("Connecting …")}</li>`;return}
 const L=onList;n.textContent=L.length;
 l.innerHTML=L.map(o=>`<li>${/^https:\/\/cdn\.discordapp\.com\//.test(o.avatar||"")?`<img src="${esc(o.avatar)}" alt="">`:`<span class="av">${esc(String(o.name||"?").slice(0,1).toUpperCase())}</span>`}${mpN(o.id,o.name||T("Member"))}</li>`).join("")}
// Liste im Bildschirm halten (am Handy steht der Zähler links, die Liste lief sonst links raus)
function placeOnl(){const p=$("onl-p");if(!p||p.classList.contains("hide"))return;p.style.right="";p.style.left="";const r=p.getBoundingClientRect(),m=8;if(r.left<m){p.style.right="auto";p.style.left="0px";const r2=p.getBoundingClientRect();if(r2.left<m)p.style.left=(m-r2.left)+"px"}else if(r.right>innerWidth-m)p.style.right=(r.right-innerWidth+m)+"px"}
addEventListener("resize",placeOnl);
document.addEventListener("click",e=>{const p=$("onl-p");if(p&&!p.classList.contains("hide")&&!e.target.closest(".onl")){p.classList.add("hide");$("onl-b")?.setAttribute("aria-expanded","false")}});
function renderAuth(){
 $("auth").innerHTML=user&&member?`<div class="onl"><button id="onl-b" aria-expanded="false" title="${esc(T("Members currently active on the website"))}"><i class="dot"></i><b id="onl-n">1</b></button><div class="pop hide" id="onl-p"><ul id="onl-l"></ul></div></div><span>${mpN(user.id,dname||T("Signed in"))}</span><a id="set-b" class="btn setb${/^#(einstellungen(\/.*)?|tasten)$/.test(location.hash)?" on":""}" href="#einstellungen" title="${T("Settings")}" aria-label="${T("Settings")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></a><a id="help-b" class="btn setb${location.hash==="#anleitung"?" on":""}" href="#anleitung" title="${T("Guide")}" aria-label="${T("Guide")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.5-2.7 4"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/></svg></a><button id="logout" class="lo" title="${T("Sign out")}" aria-label="${T("Sign out")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3.5H6a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 6 20.5h3.5M15 7.5l4.5 4.5-4.5 4.5M19.5 12H9.5"/></svg></button>`:"";
 $("logout")?.addEventListener("click",logout);
 $("onl-b")?.addEventListener("click",e=>{e.stopPropagation();const p=$("onl-p");p.classList.toggle("hide");$("onl-b").setAttribute("aria-expanded",!p.classList.contains("hide"));placeOnl()});
 drawOnline();
}
async function checkMember(session){
 user=session?.user||null;member=false;dname=user?.user_metadata?.full_name||user?.user_metadata?.name||"";
 if(user){
  if(session.provider_token){
   const {data,error}=await sb.functions.invoke("verify-guild",{body:{provider_token:session.provider_token}});
   if(error)status(T("Membership check failed. Please sign in again."));
   if(data?.name)dname=data.name;
  }
  const {data:m}=await sb.from("mitglieder").select("discord_name").eq("user_id",user.id).maybeSingle();
  member=!!m;if(m?.discord_name)dname=m.discord_name;
 }
 isAdmin=false;authReady=true;builds=[];favs=null;if(member){const {data:adm}=await sb.rpc("ist_admin");isAdmin=!!adm;mpData=null;mpLoad();await loadBuilds();await loadIcons();startOnline();startLive();loadKbRemote();loadPRots()}else{status("");stopOnline();stopLive()}
 let nx=null;try{nx=member&&sessionStorage.getItem("wwm-next");if(nx)sessionStorage.removeItem("wwm-next")}catch(x){}
 if(nx&&location.hash!==nx)history.replaceState(null,"",nx);
 renderAuth();route();
}

// Zugang nur für Gildenmitglieder
const DC='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>';
function renderGate(){
 const g=$("v-gate");
 const orbs='<span class="orb a"></span><span class="orb b"></span><span class="orb c"></span>';
 let inner;
 if(!authReady)inner=`<span class="seal">风</span><h1>${T("One moment")}</h1><p>${T("Checking sign-in …")}</p><div class="spin"></div>`;
 else if(!user)inner=`<span class="seal">风</span><h1>${T("Welcome back")}</h1><p>${T("Builds, rotations and the trainer are only for members of our guild Discord.")}</p><button class="dc" id="gate-login">${DC}${T("Sign in with Discord")}</button><p class="fine">${T("We only read your name and your server list to check your membership.")}</p>`;
 else inner=`<span class="seal">风</span><h1>${T("No access")}</h1><p>${T("You are signed in, but not recognized as a member of our guild Discord. If you just joined, sign out and back in.")}</p><button id="gate-logout" style="width:100%;justify-content:center">${T("Sign out")}</button>`;
 g.innerHTML=orbs+'<div class="login">'+inner+'</div>';
 $("gate-login")?.addEventListener("click",login);
 $("gate-logout")?.addEventListener("click",logout);
}
