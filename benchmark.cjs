'use strict';
const R=require('./engine.js'),fs=require('node:fs'),network=require('./checkpoints.json');
const seeds=[17,37,73,101,137],budgets=[2000,10000,25000,50000,100000],rows=[];
const gamma=.96;
function test(env,method,seed,steps,updates,Q){
 const {moves,reason,G,score}=R.rollout(env,Q,gamma);
 rows.push({course:env.name,method,seed,steps,updates,moves,reason,G,score});
}
for(let i=0;i<3;i++){
 const env=R.game(i),solver=R.solve(env,gamma),net=R.neural(env,network[i]);
 test(env,'Value iteration',null,null,solver.backups,solver.Q);
 test(env,'Double DQN',network[i].seed,network[i].steps,network[i].updates,net.Q);
 for(const seed of seeds)for(const planning of [0,10]){
   const agent=R.learner(env,{seed,gamma,planning});
   for(const budget of budgets){
     agent.train(budget-agent.log.steps);
     test(env,planning?'Dyna-Q':'Q-learning',seed,budget,agent.log.updates,agent.Q);
   }
 }
}
const summary=[];
for(const budget of budgets)for(const method of ['Q-learning','Dyna-Q']){
 const group=rows.filter(row=>row.method===method&&row.steps===budget);
 const win=group.filter(r=>r.reason==='dock');
 summary.push({method,training:budget,docked:win.length,attempts:group.length,
 meanG: +(group.reduce((n,r)=>n+r.G,0)/group.length).toFixed(4)});
}
console.table(summary);
console.table(rows.filter(row=>row.method==='Value iteration'||row.method==='Double DQN'));
fs.writeFileSync(process.argv[2]||'results.json',JSON.stringify({seeds,budgets,gamma,rows,summary},null,2));
