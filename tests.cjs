'use strict';
const assert=require('node:assert/strict'),R=require('./engine.js'),weights=require('./checkpoints.json');
const {decodeButton}=require('./radio.js');
for(const [line,want] of [['BTN,2\r',2],['BTN,4',4],['BTN,9',null],['BTN,-1',null],['xBTN,1',null],['READY',null]]){
 assert.equal(decodeButton(line),want);
}
const Q=new Float64Array(10);
Q[1]=12;Q[8]=10;
let u=R.update(Q,0,1,5,1,false,.96,.24,true);
assert.equal(u.target,14.6);assert(Math.abs(Q[1]-12.624)<1e-8);
u=R.update(Q,0,1,-8,1,true,.96,1,true);
assert(Math.abs(Q[1]+8)<1e-10);assert.equal(u.future,0);
let moves=0;
for(let i=0;i<3;i++){
 const e=R.game(i),m=R.solve(e),r=R.rollout(e,m.Q);
 assert.equal(r.reason,'dock');assert.equal(r.moves,[31,30,34][i]);
 assert.equal(r.path.filter(o=>o.reason==='coin').length,3);
 assert(Math.abs(m.Q[e.start*5+R.argmax(m.Q,e.start*5)]-r.G)<1e-7);
 const dqn=R.neural(e,weights[i]);
 assert(dqn.Q.every(Number.isFinite));assert.equal(R.rollout(e,dqn.Q).reason,'dock');
 assert.equal(R.rollout(e,dqn.Q).moves,weights[i].history.at(-1)[2]);
 const q=R.learner(e).train(50000),zero=R.learner(e,{planning:0}).train(30000).train(20000);
 const d=R.learner(e,{planning:10}).train(50000);
 assert.deepEqual(q.Q,zero.Q);
 assert.equal(q.log.updates,50000);assert.equal(d.log.updates,550000);
 for(const [k,item] of d.model)assert.deepEqual(e.step(Math.floor(k/5),k%5),item);
 for(const l of [q,d])assert.equal(R.rollout(e,l.Q).reason,'dock');
 for(let s=0;s<e.states;s++){
   const {pos,mask,time}=e.unpack(s);
   assert.equal(e.pack(pos,mask,time),s);
   if('#!'.includes(e.grid[pos])||e.jelly(time)===pos||mask===7&&pos===e.dock)continue;
   for(let a=0;a<5;a++){
     const o=e.step(s,a),p=e.unpack(o.s);
     assert(o.s>=0&&o.s<e.states);assert.notEqual(e.grid[p.pos],'#');
     assert.equal(p.time,(time+1)%e.period);assert.equal(p.mask&mask,mask);
     assert.equal(o.reason==='coin',p.mask!==mask);
     assert.equal(o.end,o.reason==='hit'||o.reason==='dock');
     if(o.reason==='dock')assert.equal(mask,7);
     if(o.reason==='coin')assert.equal(o.r,5);
     const target=o.r+(o.end?0:.96*m.Q[o.s*5+R.argmax(m.Q,o.s*5)]);
     assert(Math.abs(target-m.Q[s*5+a])<1e-6);moves++;
   }
 }
}
const env=R.game(0);
assert.equal(env.step(env.pack(env.dock),4).reason,'locked');
assert.equal(env.step(env.pack(env.coins[0],1),4).r,-.1);
assert.equal(env.step(env.pack(env.coins[0]),4).r,5);
assert.equal(env.step(env.pack(0),3).r,-.5);
const square=env.grid.indexOf('>');
assert.equal(env.step(env.pack(square),4).s,square+1);
const b=R.game(1),p=b.grid.indexOf('>');
assert.equal(b.flow(p,0),0);assert.equal(b.flow(p,2),3);
assert.equal(b.step(b.pack(b.jelly(1),0,0),4).reason,'hit');
assert.equal(b.step(b.pack(b.jelly(1),0,0),2).reason,'hit');
console.log(moves,'state/action checks passed. All courses, tabular agents, neural checkpoints, serial parser and Bellman tests passed.');
