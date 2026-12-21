// live.js: Builds, Wünsche, Feedback, Kommentare, Herzchen, News und Raids live aktualisieren (Supabase Realtime, postgres_changes auf dem privaten Kanal "live", SQL-Update 37)
// Bei jeder Änderung wird kurz gewartet und dann neu geladen; offene Formulare werden nicht angefasst.
let lvCh=null,lvT={},lvJoined=false;
const lvVis=v=>!$("v-"+v).classList.contains("hide");
// Jede Änderung frischt auch die Zahlen/Abzeichen der Mini-Profile auf (profil.js)
function lvLater(k,fn){clearTimeout(lvT[k]);lvT[k]=setTimeout(fn,400);if(k!=="p"){clearTimeout(lvT.p);lvT.p=setTimeout(()=>mpLoad(true),1500)}}
async function lvBuilds(id){
 const y=scrollY;await loadBuilds();bwCnt();
 if(lvVis("builds")&&wishTab&&!bwForm)bwDraw();
 const h=location.hash.slice(1);
 if(lvVis("detail")&&h.startsWith("build-")&&(!id||h.slice(6).split("/")[0]===id)){renderDetail(h.slice(6));scrollTo(0,y)}
}
async function lvWishes(){await bwLoad(true);bwCnt();if(lvVis("builds")&&wishTab&&!bwForm)bwDraw()}
// Feedback neu zeichnen, ohne angefangene Kommentare oder den Fokus zu verlieren
async function lvFeedback(full){
 if(!lvVis("feedback")){fbCount();return}
 const L=$("fb-list"),txt={},a=document.activeElement,af=a&&L.contains(a)?a.closest(".fb-kf")?.dataset.id:null,sel=af?[a.selectionStart,a.selectionEnd]:null,y=scrollY;
 L.querySelectorAll(".fb-kf").forEach(f=>{const v=f.querySelector("textarea")?.value;if(v)txt[f.dataset.id]=v});
 if(full)await loadFeedback();else{const [k,l]=await Promise.all([sb.from("feedback_kommentare").select("*").order("erstellt_am",{ascending:true}),sb.from("feedback_likes").select("feedback_id,user_id"),rxLoad()]);if(!k.error)fbKom=k.data||[];if(!l.error)fbLikes=l.data||[];fbBadge(fbUnread());drawFeedback()}
 L.querySelectorAll(".fb-kf").forEach(f=>{const t=f.querySelector("textarea");if(t&&txt[f.dataset.id])t.value=txt[f.dataset.id]});
 if(af){const t=L.querySelector(`.fb-kf[data-id="${af}"] textarea`);if(t){t.focus({preventScroll:true});try{t.setSelectionRange(...sel)}catch(e){}}}
 scrollTo(0,y)}
async function startLive(){
 if(lvCh||!sb||!user||!member)return;
 try{await sb.realtime.setAuth()}catch(e){}
 lvJoined=false;
 lvCh=sb.channel("live",{config:{private:true}})
  .on("postgres_changes",{event:"*",schema:"public",table:"builds"},p=>{const id=p.new?.id||p.old?.id;lvLater("b",()=>lvBuilds(id))})
  .on("postgres_changes",{event:"*",schema:"public",table:"build_wuensche"},()=>lvLater("w",lvWishes))
  .on("postgres_changes",{event:"*",schema:"public",table:"build_wunsch_herzen"},()=>lvLater("w",lvWishes))
  .on("postgres_changes",{event:"*",schema:"public",table:"feedback"},()=>{clearTimeout(lvT.k);lvLater("f",()=>lvFeedback(true))})
  .on("postgres_changes",{event:"*",schema:"public",table:"feedback_kommentare"},()=>lvLater("k",()=>lvFeedback(false)))
  .on("postgres_changes",{event:"*",schema:"public",table:"feedback_likes"},()=>lvLater("k",()=>lvFeedback(false)))
  .on("postgres_changes",{event:"*",schema:"public",table:"feedback_reaktionen"},()=>lvLater("k",()=>lvFeedback(false)))
  .on("postgres_changes",{event:"*",schema:"public",table:"aktivitaet"},()=>lvLater("n",nwRefresh))
  .on("postgres_changes",{event:"*",schema:"public",table:"news_versteckt"},()=>lvLater("n",nwRefresh))
  .on("postgres_changes",{event:"*",schema:"public",table:"raids"},()=>lvLater("r",rdLive))
  .on("postgres_changes",{event:"*",schema:"public",table:"raid_anmeldungen"},()=>lvLater("r",rdLive))
  .on("postgres_changes",{event:"*",schema:"public",table:"raid_guides"},()=>lvLater("r",rdLive))
  .on("postgres_changes",{event:"*",schema:"public",table:"raid_rollen"},()=>lvLater("r",rdLive))
  .on("postgres_changes",{event:"*",schema:"public",table:"raid_teams"},()=>lvLater("r",rdLive))
  .subscribe((s,err)=>{
   // Nach einer Verbindungsunterbrechung verpasste Änderungen nachladen
   if(s==="SUBSCRIBED"){if(lvJoined){lvLater("b",()=>lvBuilds());lvLater("w",lvWishes);lvLater("f",()=>lvFeedback(true));lvLater("n",nwRefresh);lvLater("r",rdLive)}lvJoined=true}
   else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT")console.warn("Live-Updates:",s,err)});
}
async function stopLive(){if(lvCh){try{await sb.removeChannel(lvCh)}catch(e){}lvCh=null}}
