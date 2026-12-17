// live.js: Builds und Wünsche live aktualisieren (Supabase Realtime, postgres_changes auf dem privaten Kanal "live", SQL-Update 36)
// Bei jeder Änderung wird kurz gewartet und dann neu geladen; offene Formulare werden nicht angefasst.
let lvCh=null,lvT={},lvJoined=false;
const lvVis=v=>!$("v-"+v).classList.contains("hide");
function lvLater(k,fn){clearTimeout(lvT[k]);lvT[k]=setTimeout(fn,400)}
async function lvBuilds(id){
 const y=scrollY;await loadBuilds();bwCnt();
 if(lvVis("builds")&&wishTab&&!bwForm)bwDraw();
 const h=location.hash.slice(1);
 if(lvVis("detail")&&h.startsWith("build-")&&(!id||h.slice(6).split("/")[0]===id)){renderDetail(h.slice(6));scrollTo(0,y)}
}
async function lvWishes(){await bwLoad(true);bwCnt();if(lvVis("builds")&&wishTab&&!bwForm)bwDraw()}
async function startLive(){
 if(lvCh||!sb||!user||!member)return;
 try{await sb.realtime.setAuth()}catch(e){}
 lvJoined=false;
 lvCh=sb.channel("live",{config:{private:true}})
  .on("postgres_changes",{event:"*",schema:"public",table:"builds"},p=>{const id=p.new?.id||p.old?.id;lvLater("b",()=>lvBuilds(id))})
  .on("postgres_changes",{event:"*",schema:"public",table:"build_wuensche"},()=>lvLater("w",lvWishes))
  .subscribe((s,err)=>{
   // Nach einer Verbindungsunterbrechung verpasste Änderungen nachladen
   if(s==="SUBSCRIBED"){if(lvJoined){lvLater("b",()=>lvBuilds());lvLater("w",lvWishes)}lvJoined=true}
   else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT")console.warn("Live-Updates:",s,err)});
}
async function stopLive(){if(lvCh){try{await sb.removeChannel(lvCh)}catch(e){}lvCh=null}}
