'use strict';
const $=id=>document.getElementById(id), R=Reef,render=makeOcean($('ocean'));
const titles={q:'Q-learning',dyna:'Dyna-Q',vi:'Value iteration',deep:'Double DQN'};
const labels={q:'Model-free · table',dyna:'Learned model + table',vi:'Known model',deep:'Model-free · network'};
const fmt=(v,d=2)=>v.toFixed(d),num=v=>v.toLocaleString('en-US');
const hints={move:'',locked:'Dock locked. Find all three coins.',coin:'Coin recovered. +5',dock:'Dock secured. +20',wall:'Rock or boundary. −0.5',drift:'Current moved you an extra tile.',hit:'Hull breached. −8'};
let e,models,config,historyLog=[],cursor=0,auto=false,replaying=false,nextAt=0,ended=false,lastTime=-1000,lastS,via=null,face=1,flash,selected=null,audio=null,sound=false,ghost=null;
const pilot=()=>$('policy').value,agent=()=>models[pilot()],at=()=>cursor?historyLog[cursor-1].s:e.start;
const over=()=>cursor>=R.LIMIT||(cursor>0&&historyLog[cursor-1].end);
const count=mask=>[1,2,4].filter(i=>mask&i).length;
const notice=msg=>$('notice').textContent=msg;
const whenStop=()=>{auto=false;replaying=false;$('auto').textContent='Run agent';$('review').textContent='Watch replay'};
function beep(freq,len=.09){
 if(!sound||!audio)return;
 let g=audio.createGain(),o=audio.createOscillator();
 o.type='triangle';o.frequency.value=freq;g.gain.value=.085;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+len);
 o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+len);
}
$('audio').onclick=()=>{if(!audio)audio=new AudioContext();audio.resume();sound=!sound;$('audio').textContent=sound?'Sound on':'Sound off';beep(580)};
function renderSummary(){
 let rows='';
 for(const [key,m] of Object.entries(models)){
   const p=m.route=R.rollout(e,m.Q,m.gamma);
   const n=m.log?num(m.log.steps):m.weights?num(m.weights.steps):'Full model';
   rows+=`<tr><td>${titles[key]}</td><td>${labels[key]}</td><td>${n}</td><td class="${p.reason==='dock'?'teal':''}">${p.reason}</td><td>${p.moves}</td><td>${fmt(p.G,3)}</td></tr>`;
 }
 $('summary').innerHTML=rows;
 $('config').textContent=`Applied to ${e.name} · seed ${config.seed} · γ ${config.gamma} · ${config.planning} planning steps per Dyna-Q move · α 0.24`;
 const trace=(label,u)=>u?`<p>${label} · s${u.s} → ${R.names[u.a]} → s${u.ns}${u.end?' (terminal)':''}<br>Q ${fmt(u.old,5)} · r ${u.r} · next max ${fmt(u.future,5)} · target ${fmt(u.target,5)} · TD ${fmt(u.td,5)} · updated Q ${fmt(u.value,5)}</p>`:'';
 const d=models.dyna;
 $('backups').innerHTML=`<p>Q-learning made ${num(models.q.log.updates)} updates. Dyna-Q made ${num(d.log.updates)}, including ${num(d.log.updates-d.log.steps)} simulated ones. Its model stored ${num(d.model.size)} distinct state/action pairs. Value iteration made ${num(models.vi.backups)} known-model backups.</p>`+trace('Q · latest real',models.q.log.latest)+trace('Dyna · latest real',d.log.latest)+trace('Dyna · latest simulated',d.log.lastPlan);
}
function train(){
 config={seed:Math.max(1,Math.min(999999,Math.floor(+$('seed').value)||17)),gamma:+$('gamma').value,planning:+$('plans').value,steps:+$('budget').value};
 $('seed').value=config.seed;
 models={q:R.learner(e,{...config,planning:0}).train(config.steps),
   dyna:R.learner(e,config).train(config.steps),vi:R.solve(e,config.gamma),deep:R.neural(e,WEIGHTS[e.id])};
 renderSummary();selected=null;refresh();
}
function course(id){
 whenStop();e=R.game(id);historyLog=[];cursor=0;lastS=e.start;via=null;lastTime=-1000;face=1;flash=null;
 [...$('maps').children].forEach((b,i)=>{b.classList.toggle('on',i===id);b.setAttribute('aria-pressed',i===id)});
 train();reset();
}
function reset(){
 whenStop();historyLog=[];cursor=0;lastS=e.start;lastTime=-1000;face=1;flash=null;via=null;selected=null;ended=false;
 notice('Collect 3 gold coins, avoid the red mines, then enter the dock.');
 refresh();sendHUD('READY');
}
function execute(a,pilotName){
 if(over()||replaying)return;
 const state=at(),o=e.step(state,a);
 historyLog.splice(cursor);
 historyLog.push({state,a,...o,pilot:pilotName});
 showFrame(cursor+1,true);
 sendHUD(o.reason.toUpperCase());
 if(o.reason==='coin'){beep(832);setTimeout(()=>beep(1210),85)}
 else if(o.reason==='hit')beep(73,.39);
 else if(o.reason==='dock'){beep(600);setTimeout(()=>beep(900),120);setTimeout(()=>beep(1200),240)}
 else beep(o.reason==='wall'?130:335,.045);
}
function player(a){whenStop();execute(a,'Human')}
function stepAgent(){const k=pilot();execute(R.argmax(models[k].Q,at()*5),titles[k])}
function showFrame(n,animate=false){
 cursor=n;const o=historyLog[n-1];selected=null;
 via=animate&&o?o.via:null;lastS=animate&&o?o.state:at();lastTime=animate?performance.now():-1000;
 flash=o&&({coin:'#ffe188',hit:'#ff6d6a',dock:'#69ffbd'})[o.reason];
 if(o&&(o.a===3||o.a===0))face=o.a===3?-1:1;
 if(n===0)face=1;
 if(over()){
   whenStop();
   if(n===historyLog.length&&o.reason==='dock'&&historyLog.every(x=>x.pilot==='Human')){
     try{let key='abyss.best.'+e.id;if(!localStorage[key]||Number(localStorage[key])>n)localStorage[key]=String(n)}catch{}
   }
 }
 const msg=!o?'Starting position':hints[o.reason]||`${o.pilot} · ${R.names[o.a]} · −0.1`;
 notice(n>=R.LIMIT&&!o.end?'Move limit reached.':msg);refresh();
}
function setInspect(){
 const m=agent(),s=at(),u=e.unpack(s),top=R.argmax(m.Q,s*5),a=selected??top;
 $('sid').textContent=`s${s} · t${u.time}`;
 $('who').textContent=replaying?'Replay':auto?'Auto':over()?'End':cursor<historyLog.length?'Review':'Manual';
 $('meta').textContent=pilot()==='vi'?`Known rules · ${m.sweeps} sweeps · γ ${m.gamma}`:pilot()==='deep'?`Frozen net · ${num(m.weights.steps)} moves · γ ${m.gamma}`:`${num(m.log.steps)} moves · ${num(m.log.updates)} updates · γ ${m.gamma}`;
 if(over()){
   $('bars').innerHTML='';$('inspect').textContent='Scrub back one move to inspect the final action.';
   $('action').textContent=historyLog[cursor-1].end?'Terminal state':'Time limit reached';
   $('equation').textContent=historyLog[cursor-1].end?'Future value = 0':'Truncated. Bootstrapping is allowed.';
   $('hypothesis').textContent='Use the flight recorder to inspect an earlier state.';return;
 }
 const row=Array.from(m.Q.slice(s*5,s*5+5)),lo=Math.min(0,...row),hi=Math.max(0,...row),span=hi-lo||1;
 const bars=$('bars');bars.replaceChildren();
 row.forEach((v,i)=>{
   const b=document.createElement('button');b.className=(i===top?'top ':'')+(a===i?'pick':'');
   b.innerHTML=`<span>${R.names[i]}</span><span class="track"><i style="left:${100*(Math.min(v,0)-lo)/span}%;width:${100*Math.abs(v)/span}%;background:${v<0?'#ff7386':i===top?'#ffc14e':'#5ab9bc'}"></i></span><span class="nval">${fmt(v)}</span>`;
   b.onclick=()=>{selected=i;setInspect();$('bars').children[i].focus({preventScroll:true})};bars.appendChild(b);
 });
 $('inspect').textContent=`Greedy move · ${R.names[top]}. Pick any action above to inspect it.`;
 const o=e.step(s,a),future=o.end?0:m.Q[o.s*5+R.argmax(m.Q,o.s*5)],target=o.r+m.gamma*future,td=target-row[a],alpha=+$('step').value;
 $('action').textContent=`${R.names[a]} → s${o.s} · ${o.reason}`;
 const eq=(l,r)=>`<div class="eq"><span>${l}</span><b>${r}</b></div>`;
 $('equation').innerHTML=eq('Current Q',fmt(row[a],4))+eq('r + γ × max Q′',`${o.r} + ${m.gamma} × ${fmt(future,3)}`)+eq('Target',fmt(target,4))+eq('TD error',fmt(td,4))+eq('Q + α × TD',fmt(row[a]+alpha*td,4));
 $('hypothesis').textContent=pilot()==='deep'?'Practice only. The network trains with replay, a target net and gradients.':pilot()==='vi'?'Practice only. Value iteration uses full model backups.':'A hypothetical Q update. Playing leaves the trained table frozen.';
}
function refresh(){
 const u=e.unpack(at()),m=count(u.mask),o=historyLog[cursor-1];
 const path=agent().route,other=path.path[Math.min(cursor,path.moves)-1],oi=e.unpack(other?other.s:e.start);
 ghost=$('ghost').checked?{pos:oi.pos,f:other?.a===3?-1:1}:null;
 $('pace').hidden=!ghost;
 $('pace').textContent=titles[pilot()]+' ghost · '+count(oi.mask)+'/3 coins · '+(cursor>=path.moves?path.reason+' on move '+path.moves:'move '+cursor);
 const score=historyLog.slice(0,cursor).reduce((a,b)=>a+b.r,0);
 $('coins').innerHTML=[0,1,2].map(i=>`<i class="${i<m?'filled':''}"></i>`).join('');$('coins').setAttribute('aria-label',m+' of 3 coins');
 $('moves').textContent=cursor;$('score').textContent=fmt(score,1);
 try{$('best').textContent=localStorage['abyss.best.'+e.id]||'—'}catch{$('best').textContent='—'}
 $('scrub').max=historyLog.length;$('scrub').value=cursor;$('scrub').disabled=!historyLog.length;
 $('frame').textContent=cursor+' / '+historyLog.length;
 $('record').textContent=(o?`${o.pilot} · s${o.state} → ${R.names[o.a]} → s${o.s} · r ${o.r}`:'Move to record a flight.')+`  /  x ${u.pos%15}, y ${Math.floor(u.pos/15)} · coins ${u.mask.toString(2).padStart(3,'0')} · tide ${u.time}`;
 $('live').hidden=cursor===historyLog.length&&!replaying;$('save').disabled=!historyLog.length;
 $('single').disabled=over();$('auto').textContent=auto?'Pause':replaying?'Pause replay':over()?'Run again':'Run agent';
 $('quickRun').textContent=$('auto').textContent;
 ended=!!over();$('end').hidden=!ended;
 if(ended){
   const win=o.reason==='dock';$('eyebrow').textContent=`${e.name} / ${o.pilot}`;$('verdict').textContent=win?'Dock secured':o.reason==='hit'?'Hull breached':'Out of moves';
   $('endInfo').textContent=`${m}/3 coins · ${cursor} moves · ${fmt(score,1)} reward`;
   if(ghost&&win&&historyLog.every(v=>v.pilot==='Human')){
     $('eyebrow').textContent=path.reason!=='dock'||cursor<path.moves?'You beat '+titles[pilot()]:cursor===path.moves?'Tie with '+titles[pilot()]:titles[pilot()]+' won by '+(cursor-path.moves)+' moves';
   }
   $('next').hidden=!win;$('next').textContent=e.id===2?'First course':'Next course';
 }
 setInspect();
}
function toggle(){
 if(auto||replaying){whenStop();refresh();return}
 if(over())reset();auto=true;nextAt=0;refresh();
}
function tick(t){
 if(document.body.dataset.view==='home'){requestAnimationFrame(tick);return}
 if((auto||replaying)&&t>=nextAt&&!$('info').open&&!document.hidden){
   nextAt=t+Number($('speed').value);
   if(replaying){if(cursor<historyLog.length)showFrame(cursor+1,true);else{whenStop();refresh()}}
   else stepAgent();
 }
 const path=$('trail').checked?historyLog.slice(0,cursor).map(v=>v.state%135):[];
 render(e,at(),lastS,via,t-lastTime,face,t,path,$('grid').checked,flash,ghost);
 requestAnimationFrame(tick);
}
$('auto').onclick=toggle;$('single').onclick=()=>{whenStop();stepAgent()};
$('ghost').onchange=refresh;
$('restart').onclick=$('again').onclick=reset;
$('next').onclick=()=>course((e.id+1)%3);
$('review').onclick=()=>{whenStop();replaying=true;nextAt=performance.now()+400;showFrame(0)};
$('policy').onchange=()=>{whenStop();selected=null;refresh()};
$('scrub').oninput=()=>{whenStop();showFrame(+$('scrub').value)};
$('live').onclick=()=>{whenStop();showFrame(historyLog.length)};
$('step').oninput=()=>{$('stepVal').textContent=fmt(+$('step').value);setInspect()};
$('train').onclick=()=>{whenStop();train();notice('Training complete. Agents are frozen during play.')};
$('save').onclick=()=>{
 const run={version:1,course:e.name,courseId:e.id,start:e.start,actions:historyLog,config,neuralSeed:WEIGHTS[e.id].seed};
 const url=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:'application/json'}));
 let link=document.createElement('a');link.href=url;link.download='abyss-'+(e.id+1)+'-run.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
};
R.courses.forEach((m,i)=>{let b=document.createElement('button');b.innerHTML=`<span>0${i+1}</span>${m.name}`;b.onclick=()=>course(i);$('maps').appendChild(b)});
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>player(+b.dataset.a));
let lastKey=0;
document.addEventListener('keydown',ev=>{
 if(document.body.dataset.view==='home'||$('info').open||ev.ctrlKey||ev.altKey||ev.metaKey)return;
 let k=ev.key.toLowerCase(),tag=ev.target.tagName;
 if((['SELECT','INPUT'].includes(tag)&&(k.startsWith('arrow')||k===' '||ev.target.type==='number'))||(tag==='BUTTON'&&k===' '))return;
 let a=({arrowright:0,d:0,arrowup:1,w:1,arrowdown:2,s:2,arrowleft:3,a:3,' ':4})[k];
 if(typeof a==='number'){
   ev.preventDefault();if(ev.repeat&&performance.now()-lastKey<150)return;lastKey=performance.now();player(a);
 }else if(k==='r'&&!ev.repeat)reset();else if(k==='p'&&!ev.repeat)toggle();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){whenStop();refresh()}});
function manual(html){
 whenStop();refresh();$('copy').innerHTML=html;
 if(!$('info').open)$('info').showModal();
}
$('close').onclick=()=>$('info').close();
$('guide').onclick=()=>manual(`<h2>Three coins. One way home.</h2>
<p>Guide the yellow submarine through all three gold coins. The blue dock on the right opens after the last one. Finish within 96 moves. You can control every move or let a pilot take over.</p>
<h3>Controls</h3><p>Use <strong>WASD</strong>, arrows or the buttons under the sea. Space or Hold spends a turn. Hold a movement key to keep going. R restarts. P starts or pauses the selected agent. The sea waits for your next move.</p>
<h3>Read the water</h3><p>Rock stops movement. Blue chevrons push one extra tile after your move, including Hold. In courses 2 and 3 currents reverse every two moves. Red mines and pink jellyfish end the dive. A pink dash marks the jelly’s next position. Avoid landing there and avoid swapping places with it.</p>
<h3>Reward</h3><p>Each new coin earns <strong>+5</strong>. Docking earns <strong>+20</strong>. A normal move costs 0.1, hitting a wall costs 0.5 and a collision costs 8. Only one reward applies per turn. Your best counts fully human finishes only.</p>
<h3>Race a pilot</h3><p>Turn on Race AI. The cyan ghost follows the selected pilot’s route, one step per move. It has its own coins. A shorter successful dive wins. Switching the policy also changes the ghost.</p>
<h3>Take a different route</h3><p>Open AI lab and use the recorder to return to an earlier move. Playing from there replaces the later moves. Save run first to keep the complete JSON record. Select an action bar to inspect it without moving.</p>`);
$('explain').onclick=()=>manual(`<h2>Predict the next update</h2>
<p>One state holds your cell, which coins you took and the tide phase. The five action values estimate future discounted reward if you go that way and then act greedily.</p>
<p><strong>Target = r + γ × max Q(next, action)</strong></p><p>Take a coin worth 5. If the best next action is worth 10 and γ is 0.96, the target is 14.6. If you crashed or docked, use zero for the future.</p>
<p><strong>TD error = target − current Q</strong></p><p>Suppose the current Q is 12. The error is +2.6. With α = 0.24 the new Q is 12 + 0.24 × 2.6 = <strong>12.624</strong>.</p>
<p>Try α = 0 and α = 1. The slider illustrates a single tabular update. The inspector queries the game rules to show a possible outcome. Q-learning itself sees only transitions sampled in training.</p>`);
$('learn').onclick=()=>manual(`<h2>Four ways to choose a move</h2>
<h3>Q-learning · model-free</h3><p>Updates one table entry from one observed transition. In the experiment station, set training moves to zero. All actions tie, so the frozen pilot defaults to Right.</p>
<h3>Dyna-Q · learned model</h3><p>Also stores what happened for every visited state and action. It samples those pairs and repeats the same update on predicted transitions. This works here because the rules are deterministic. Set planning to 0 and compare with Q-learning.</p>
<h3>Value iteration · known model</h3><p>Uses the full rules to compute every possible move. It repeatedly backs up values until they stabilise. It gets more information than either learner.</p>
<h3>Double DQN · model-free</h3><p>A neural network maps position, coin flags and tide to five Q-values. It learns from a replay buffer. The online network picks the next action and an older copy evaluates it. The shipped weights were trained on each course separately with varied starting states. This is a state-based model.</p>
<h3>What to test</h3><p>Set γ to zero and compare with 0.96. Watch a pilot value an immediate coin over the distant dock. Inspect the final update logs under the table. The move limit truncates evaluation. Only collisions and docking zero the next value during training.</p>`);
$('usb').onclick=()=>{manual(`<h2>Physical controls</h2><p>The optional serial controller uses five buttons and the built-in LED on an Arduino Uno. The source ZIP includes firmware and wiring notes. Only choose your own board running that sketch. The game sends status lines and reads button presses at 115200 baud.</p><p>Use a desktop browser with Web Serial. If needed, serve the directory on localhost. The keyboard and touch controls work without hardware.</p><button class="mint" id="connect"></button><p id="serialStatus"></p>`);wireControls()};
course(0);$('step').oninput();requestAnimationFrame(tick);
