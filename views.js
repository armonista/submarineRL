function setView(view){
 whenStop();document.body.dataset.view=view;
 Vista.choose(e.id);refresh();window.scrollTo(0,0);
 if(view==='play')$('quickPolicy').value=pilot();
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
$('playDive').onclick=()=>{reset();setView('play')};
$('openLab').onclick=()=>{reset();setView('lab')};
$('hSound').onclick=()=>{$('audio').click();$('hSound').textContent=$('audio').textContent};
$('hHelp').onclick=()=>$('guide').click();
$('toHome').onclick=()=>{setView('home');$('hSound').textContent=$('audio').textContent};
$('toHome').onkeydown=ev=>{if(ev.key==='Enter')$('toHome').click()};
$('labView').onclick=()=>setView('lab');$('gameView').onclick=()=>setView('play');
$('quickPolicy').innerHTML=$('policy').innerHTML;$('quickPolicy').onchange=()=>{$('policy').value=$('quickPolicy').value;$('policy').onchange();$('quickPolicy').blur()};
$('quickRun').onclick=toggle;$('quickLab').onclick=()=>setView('lab');
document.addEventListener('keydown',ev=>{
 if($('info').open)return;
 if(document.body.dataset.view==='home'){
   if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();Vista.choose((e.id+(ev.key==='ArrowRight'?1:2))%3)}
   if(ev.key==='Enter'&&ev.target.tagName!=='BUTTON')$('playDive').click();
 }else if(ev.key==='Escape')$('toHome').click();
});
let posterTime=-1000,prevView;
function paintLobby(t){
 const view=document.body.dataset.view;
 if(t-posterTime>1000/30||view!==prevView){
  Vista.frame(t);prevView=view;posterTime=t;
 }
 requestAnimationFrame(paintLobby);
}
requestAnimationFrame(paintLobby);
