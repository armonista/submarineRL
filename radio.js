// Only open a physical port after an explicit user gesture. Ignore arbitrary input.
let bridge=null;
function decodeButton(line){
 const match=/^BTN,([0-4])$/.exec(line.trim());return match?Number(match[1]):null;
}
function radioStatus(txt){
 const note=document.getElementById('serialStatus');if(note)note.textContent=txt;
 const button=document.getElementById('connect');if(button)button.textContent=bridge?'Disconnect':'Connect board';
 $('usb').textContent=bridge?'Controller on':'Controller';
}
function sendHUD(kind){
 let b=bridge;if(!b||b.closing||!b.writer)return;
 const u=e.unpack(at());
 const line=['HUD',e.id+1,u.pos%15,Math.floor(u.pos/15),count(u.mask),kind].join(',')+'\n';
 b.writer.write(new TextEncoder().encode(line)).catch(()=>{radioStatus('Write failed. Reconnect the board.')});
}
async function closeBridge(b){
 if(b.closing)return;b.closing=true;
 try{await b.reader.cancel()}catch{}
 try{b.reader.releaseLock()}catch{}
 try{b.writer.releaseLock()}catch{}
 try{await b.port.close()}catch{}
 if(bridge===b)bridge=null;
 radioStatus('Board disconnected.');
}
async function listenBoard(b){
 let rest='',decoder=new TextDecoder();
 try{
   while(!b.closing){
     let {value,done}=await b.reader.read();if(done)break;
     rest+=decoder.decode(value,{stream:true});
     let lines=rest.split('\n');rest=lines.pop();if(rest.length>80)rest='';
     for(const line of lines){
       const a=decodeButton(line);
       if(a!==null&&!$('info').open&&!document.hidden&&document.body.dataset.view!=='home')player(a);
       if(line.trim()==='READY')sendHUD('READY');
     }
   }
 }catch{}finally{if(!b.closing)await closeBridge(b)}
}
function wireControls(){
 radioStatus(bridge?'Board connected. Close this window to play.':'No board connected.');
 const btn=$('connect');
 if(!navigator.serial){
    btn.disabled=true;radioStatus('Web Serial is unavailable here. Use a compatible desktop browser on localhost.');return;
 }
 btn.onclick=async()=>{
   if(bridge){await closeBridge(bridge);return}
   let port;
   try{
     port=await navigator.serial.requestPort();
     await port.open({baudRate:115200});
     const b={port,reader:port.readable.getReader(),writer:port.writable.getWriter(),closing:false};
     bridge=b;radioStatus('Connected. Close this window and try a button.');listenBoard(b);sendHUD('READY');
   }catch(err){if(port&&!bridge)try{await port.close()}catch{}radioStatus('Connection unavailable. '+err.message)}
 };
}
if(typeof module!=='undefined')module.exports={decodeButton};
