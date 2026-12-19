// Abyss Relay. The browser, lab, game and tests share this one transition function.
'use strict';
const Reef=(()=>{
const names=['Right','Up','Down','Left','Hold'], dx=[1,0,0,-1,0], dy=[0,-1,1,0,0];
const W=15,H=9,N=W*H,A=5,LIMIT=96;
const courses=[
  {name:'Sunlit Shelf',accent:'#67f4db',sea:['#235982','#0f3b60','#08233f','#041329'],map:[
   '.....#.........',
   '..o..#....!....',
   '.......##...o..',
   '.##.!...#...##.',
   '.S....#...!....',
   '...#..#.....#.D',
   '.!.#....!.>....',
   '.....!o...#..!.',
   '..........#....']},
  {name:'Wreck Passage',accent:'#ffbb69',sea:['#c57254','#663861','#29234c','#090e26'],moving:[[8,5],[8,4],[8,3],[8,4]],map:[
   '...#......#....',
   '.!.#..o...#.!o.',
   '.....!#...>....',
   '.###..#..!.###.',
   '.S.....<.....#.',
   '..!#..#...#..#.',
   '...#.v#.!...!.D',
   '.o..!.#...#....',
   '......#...#....']},
  {name:'Violet Trench',accent:'#d2a0ff',sea:['#493e78','#2a295c','#171f43','#0b1028'],moving:[[7,5],[7,4],[7,3],[7,4]],map:[
   '.....#.!....#..',
   '..#..#...#..#o.',
   '.o#..>..o#.!...',
   '.##.!#...#..^..',
   '..#..#...#!.##.',
   '.S...!.<#...#..',
   '..##...!#.#..!.',
   '....!#....#...D',
   '.!...#..!.#.!..']}
];
function random(seed){let t=seed>>>0;return ()=>{t=(t+0x6d2b79f5)>>>0;let n=Math.imul(t^t>>>15,1|t);n^=n+Math.imul(n^n>>>7,61|n);return ((n^n>>>14)>>>0)/4294967296}}
const cell=(x,y)=>x+y*W;
function game(id=0){
 const spec=courses[id],grid=spec.map.join(''),period=spec.moving?4:1,coins=[];
 if(spec.map.some(line=>line.length!==W)||spec.map.length!==H)throw Error('Map size');
 for(let i=0;i<N;i++)if(grid[i]==='o')coins.push(i);
 if(coins.length!==3)throw Error('Check coin count');
 const dock=grid.indexOf('D'),start=grid.indexOf('S'),states=N*8*period;
 const pack=(pos,mask=0,time=0)=>pos+N*(mask+8*time);
 const unpack=s=>({pos:s%N,mask:Math.floor(s/N)%8,time:Math.floor(s/(8*N))});
 const jelly=t=>spec.moving?cell(...spec.moving[t%4]):-1;
 const flow=(p,t)=>{let a='>^v<'.indexOf(grid[p]);return a<0||t<2?a:3-a};
 const move=(p,a)=>{
   const x=p%W+dx[a],y=Math.floor(p/W)+dy[a],b=cell(x,y);
   return x<0||y<0||x>=W||y>=H||grid[b]==='#'?p:b;
 };
 function step(s,a){
   let {pos,mask,time}=unpack(s),next=(time+1)%period;
   let via=move(pos,a),current=flow(via,time),p=current<0?via:move(via,current);
   let hit=grid[p]==='!'||p===jelly(next)||(p===jelly(time)&&pos===jelly(next));
   const k=coins.indexOf(p),collect=!hit&&k>=0&&!(mask&(1<<k));
   if(collect)mask|=1<<k;
   const win=!hit&&p===dock&&mask===7;
   const reason=hit?'hit':win?'dock':collect?'coin':via===pos&&a!==4?'wall':p===dock?'locked':p!==via?'drift':'move';
   const r=hit?-8:win?20:collect?5:reason==='wall'?-.5:-.1;
   return {s:pack(p,mask,next),r,end:hit||win,reason,via};
 }
 return {...spec,id,start,dock,grid,coins,period,states,pack,unpack,jelly,flow,step};
}
function argmax(q,at=0){let k=0;for(let a=1;a<A;a++)if(q[at+a]>q[at+k])k=a;return k}
function update(Q,s,a,r,ns,end,gamma,alpha,inspect=false){
 const offset=s*A+a,old=Q[offset],future=end?0:Q[ns*A+argmax(Q,ns*A)],target=r+gamma*future,td=target-old;
 Q[offset]=old+alpha*td;
 if(inspect)return {s,a,r,ns,end,gamma,alpha,old,future,target,td,value:Q[offset]};
}
function learner(env,{seed=17,alpha=.24,gamma=.96,planning=0}={}){
 const Q=new Float64Array(A*env.states),seen=[],model=new Map(),rng=random(seed),planR=random(seed+371),counts=new Uint32Array(Q.length);
 const log={steps:0,updates:0,episodes:0,wins:0,latest:null,lastPlan:null,curve:[]};
 function observe(s,a,o){
   const k=s*A+a;counts[k]++;
   log.latest=update(Q,s,a,o.r,o.s,o.end,gamma,alpha,true);log.steps++;log.updates++;
   if(planning){
     if(!model.has(k))seen.push(k);
     model.set(k,o);
     for(let j=0;j<planning;j++){
       const key=seen[Math.floor(planR()*seen.length)],m=model.get(key);
       log.lastPlan=update(Q,Math.floor(key/A),key%A,m.r,m.s,m.end,gamma,alpha,j===planning-1);
     }
     log.updates+=planning;
   }
 }
 let state=env.start,age=0,blockWins=0;
 function advance(){
   const eps=.06+.94*Math.exp(-log.steps/17000);
   let a;
   if(rng()<eps)a=Math.floor(rng()*A);
   else {
    const offset=state*A,high=Q[offset+argmax(Q,offset)];
    let ties=0;
    for(let i=0;i<A;i++)if(Q[offset+i]===high&&rng()*(++ties)<1)a=i;
   }
   const o=env.step(state,a);
   observe(state,a,o);state=o.s;age++;
   if(o.end||age>=LIMIT){
     if(o.reason==='dock'){log.wins++;blockWins++}
     log.episodes++;age=0;state=env.start;
   }
   if(log.steps%2000===0){log.curve.push({steps:log.steps,wins:blockWins});blockWins=0}
 }
 function train(n){for(let i=0;i<n;i++)advance();return api}
 const api={Q,log,train,observe,counts,model,planning,seed,gamma,alpha};
 return api;
}
// Known-model synchronous Bellman optimality backups. Ignore cells where no decision occurs.
function solve(env,gamma=.96){
 const valid=[];
 for(let s=0;s<env.states;s++){
   const {pos,mask,time}=env.unpack(s);
   if('#!'.includes(env.grid[pos])||pos===env.jelly(time)||pos===env.dock&&mask===7)continue;
   for(let a=0;a<A;a++)valid.push({k:s*A+a,...env.step(s,a)});
 }
 const Q=new Float64Array(env.states*A),V=new Float64Array(env.states);
 let sweeps=0,residual=Infinity;
 while(residual>1e-8&&sweeps<1000){
   for(const o of valid)Q[o.k]=o.r+(o.end?0:gamma*V[o.s]);
   residual=0;
   for(let s=0;s<V.length;s++){
     const v=Q[s*A+argmax(Q,s*A)];residual=Math.max(residual,Math.abs(V[s]-v));V[s]=v;
   }
   sweeps++;
 }
 return {Q,sweeps,residual,backups:sweeps*valid.length,gamma};
}
function rollout(env,Q,gamma=.96,start=env.start){
 let s=start,score=0,G=0,path=[],reason='timeout';
 for(let t=0;t<LIMIT;t++){
   const a=argmax(Q,s*A),o=env.step(s,a);
   score+=o.r;G+=o.r*gamma**t;path.push({state:s,a,...o});s=o.s;
   if(o.end){reason=o.reason;break}
 }
 return {reason,score,G,path,moves:path.length};
}
// Compact neural checkpoint. Hidden layers use ReLU. Inputs are one-hot cell, mask and tide.
function neural(env,weights){
 const Q=new Float64Array(env.states*A);
 for(let s=0;s<env.states;s++){
   const {pos,mask,time}=env.unpack(s);
   let x=new Float64Array(N+8+env.period);x[pos]=1;x[N+mask]=1;x[N+8+time]=1;
   weights.layers.forEach(({w,b},idx)=>{
     const out=new Float64Array(b.length);
     for(let i=0;i<b.length;i++){
       let v=b[i];for(let j=0;j<x.length;j++)v+=x[j]*w[j*b.length+i];
       out[i]=idx===weights.layers.length-1?v:Math.max(0,v);
     }
     x=out;
   });
   Q.set(x,s*A);
 }
 return {Q,gamma:weights.gamma,weights};
}
return {game,learner,solve,rollout,neural,random,update,courses,argmax,W,H,A,N,names,LIMIT};
})();
if(typeof module!=='undefined')module.exports=Reef;
