// Export all transitions. Training code queries only the action selected by the agent.
const R=require('./engine.js'),fs=require('node:fs');
const data=R.courses.map((_,i)=>{
 const e=R.game(i);
 const resets=Array.from({length:e.states},(_,s)=>s).filter(s=>{
    const {pos,time}=e.unpack(s);
    return '.S'.includes(e.grid[pos])&&pos!==e.jelly(time);
 });
 return {resets,start:e.start,period:e.period,n:R.N,limit:R.LIMIT,table:Array.from({length:e.states},(_,s)=>R.names.map((_,a)=>{
   let o=e.step(s,a);return [o.s,o.r,+o.end];
 }))};
});
fs.writeFileSync('worlds.json',JSON.stringify(data));
