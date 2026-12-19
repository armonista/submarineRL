'use strict';
// All poster art is drawn on a low-resolution grid. The reef, the sub and the lettering use separate layers.
const Vista=(()=>{
const $=id=>document.getElementById(id),sky=$('panorama'),out=sky.getContext('2d');
const board=(w,h)=>{const b=document.createElement('canvas');b.width=w;b.height=h;return b};
let c,scene,ship,tile=-1,ww=0,hh=0,dust=[],school=[];
const palettes=[
 ['#3cead8','#1083a9','#104a86','#0a2352','#03112b','#62ffdd','#ff7578'],
 ['#ffd581','#e67c5b','#713764','#292356','#101833','#ffad80','#ffcf68'],
 ['#f3a8ff','#905bdd','#4e35a2','#202158','#0d0e2b','#c995ff','#ff62ba']
];
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function circle(x,y,w,h,col){
 for(let j=-h;j<=h;j++){const u=Math.round(Math.sqrt(Math.max(0,1-j*j/h/h))*w);box(x-u,y+j,2*u+1,1,col)}
}
function line(x,y,X,Y,color,z=1){
 let n=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y)))||1;
 for(let j=0;j<=n;j++)box(x+(X-x)*j/n,y+(Y-y)*j/n,z,z,color)
}
function poly(coords,color){
 const pts=[];for(let i=0;i<coords.length;i+=2)pts.push([coords[i],coords[i+1]]);
 const yy=pts.map(v=>v[1]);for(let y=Math.min(...yy);y<=Math.max(...yy);y++){
   const x=[];let a=pts.at(-1);
   for(const b of pts){
     if((y>=a[1])!==(y>=b[1]))x.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));a=b;
   }
   x.sort((a,b)=>a-b);for(let i=0;i<x.length;i+=2)box(x[i],y,Math.max(1,x[i+1]-x[i]),1,color);
 }
}
function light(x,y,r,hue,strength=.4){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hue);g.addColorStop(1,hue+'00');
 c.save();c.globalAlpha=strength;box(x-r,y-r,r*2,r*2,g);c.restore()
}
function letters(){
 c=$('logo').getContext('2d');
 const font={
  A:['01110','11111','11011','11011','11111','11011','11011'],
  B:['11110','11011','11011','11110','11011','11011','11110'],
  Y:['11011','11011','11011','01110','01110','01110','01110'],
  S:['01111','11000','11000','01110','00011','00011','11110'],
  R:['11110','11011','11011','11110','11100','11011','11011'],
  E:['11111','11000','11000','11110','11000','11000','11111'],
  L:['11000','11000','11000','11000','11000','11000','11111']
 };
 function word(text,y,gold,offset){
   const points=[];
   [...text].forEach((ch,i)=>font[ch].forEach((row,j)=>[...row].forEach((on,k)=>{
    if(on==='1')points.push([offset+i*43+k*7+(j<3?4:j<6?2:0),y+j*6,j])
   })));
   for(const [x,v] of points)box(x-3,v-3,13,19,'#03152e');
   for(const [x,v] of points)box(x-1,v+3,9,8,gold?'#9c3626':'#086393');
   for(const [x,v] of points)box(x,v+2,7,7,gold?'#ec6a16':'#2dc1c6');
   for(const [x,v,j] of points){
     box(x,v,7,6,gold?['#fff49b','#ffdd62','#ffd653','#ffc035','#ffb42a','#ffa022','#ff9521'][j]:['#ffffff','#f6fff7','#f6fff7','#edfffc','#defbf4','#c6f5f3','#abe3ec'][j]);
   }
 }
 word('ABYSS',4,false,7);word('RELAY',52,true,3);
}
function submarine(){
 ship=board(187,119);c=ship.getContext('2d');
 const ink='#061632',line1='#704022',metal='#225274',rust='#ad451c',gold='#ffad1c',lemon='#ffdf55',shine='#fffac8';
 // twin fins and rudder
 poly([124,52,158,29,170,30,165,57,143,65,165,89,151,90,120,74],ink);
 poly([130,54,159,34,166,34,161,56,144,60],gold);
 poly([139,51,159,38,158,41,141,54],lemon);
 poly([124,69,142,65,159,86,151,86],rust);
 poly([140,48,160,34,156,47,146,54], '#ea5820');
 box(147,55,27,14,ink);box(155,58,19,7,metal);box(156,58,17,2,'#b0e9e9');
 box(165,52,7,18,ink);box(167,52,2,16,'#5487a1');
 // telescope, beacon, hatch and aerial
 line(119,19,114,46,ink,3);box(118,17,5,5,ink);box(119,17,3,3,'#ff8258');
 box(76,9,12,29,ink);box(64,8,22,12,ink);box(66,7,6,15,ink);
 box(72,10,11,6,'#357197');box(73,10,10,2,'#93d9de');box(66,10,4,9,'#62ffe4');box(79,12,6,16,'#245773');box(80,12,2,15,'#73b6bf');
 box(59,30,49,19,ink);box(64,25,39,12,ink);box(67,27,34,13,gold);box(63,32,43,12,rust);box(63,32,41,5,lemon);box(67,27,33,2,shine);
 box(94,18,10,9,ink);box(96,19,6,6,'#ff4728');box(97,19,4,2,'#fff298');light(99,21,12,'#ff6941',.7);
 box(40,95,83,10,ink);box(44,98,75,3,metal);box(50,88,9,12,ink);box(106,88,9,12,ink);
 circle(125,66,35,21,ink);circle(127,65,30,17,metal);circle(129,63,28,12,'#4886a3');
 for(let j=0;j<3;j++){box(142+j*5,50+j*2,3,29-j*4,ink);box(141+j*5,52+j*2,1,24-j*3,'#c4d9ba')}
 // pressure hull with stepped bands
 circle(82,65,65,34,ink);circle(82,65,62,31,rust);circle(78,61,61,29,ink);circle(79,61,58,26,'#f17a13');
 circle(79,58,56,23,gold);circle(74,51,50,15,lemon);circle(72,44,38,7,'#fff584');
 box(53,39,36,3,shine);box(42,42,15,3,shine);box(93,40,8,2,shine);
 poly([26,72,42,78,111,79,133,71,126,83,111,91,66,95,40,88],rust);
 poly([38,82,77,89,112,87,95,94,65,94],line1);
 box(72,76,57,5,'#ffce36');box(80,83,35,2,'#f48419');
 for(let i=0;i<4;i++){let x=103+i*6;box(x,55,4,14,line1);box(x,55,4,11,ink);box(x,68,4,2,'#ffe488')}
 for(let x of [94,128])for(let y of [50,70]){box(x,y,3,3,rust);box(x,y,2,1,shine)}
 // cockpit and brass porthole
 circle(54,62,29,29,ink);circle(54,62,26,26,'#bb5420');circle(54,60,26,25,'#ffce42');circle(54,59,24,23,'#fff49b');circle(54,61,23,23,ink);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(53+24*Math.cos(a),60+24*Math.sin(a),2,2,line1)}
 circle(54,61,19,19,'#113b66');circle(54,58,18,16,'#087da2');circle(51,54,14,12,'#1ec7c8');
 poly([38,56,47,45,57,44,63,46,42,70,39,65],'#63f0dd');
 poly([44,70,64,47,66,50,46,73],'#26d5d6');box(43,51,6,4,shine);box(47,48,8,4,shine);box(42,55,4,4,'#d5ffed');box(62,65,4,4,'#68ecfd');box(58,69,4,2,'#40dfef');
 // lower fin
 poly([78,70,101,68,115,76,127,90,106,92,78,82],ink);
 poly([81,73,100,72,120,87,106,88,81,79],gold);line(83,73,99,73,lemon,2);line(87,78,111,86,rust,2);
 box(14,64,15,16,ink);box(14,66,13,10,metal);box(12,65,7,13,ink);box(12,67,5,9,'#9bffff');box(11,69,4,6,'#ffffed');
}
function scatter(w,h,id,mini=false){
 const pal=palettes[id],r=Reef.random(133+id),ri=n=>Math.floor(r()*n),at=arr=>arr[ri(arr.length)];
 const g=c.createLinearGradient(0,0,0,h);
 [0,.2,.44,.7,1].forEach((v,i)=>g.addColorStop(v,pal[i]));box(0,0,w,h,g);
 light(w*.67,0,h*.74,pal[0],.85);
 for(let i=0;i<52;i++){
   const x=ri(w*1.45),wide=1+ri(w*.07);
   c.globalAlpha=.035+r()*.07;let sl=(x/w-.88)*.72;
   poly([x,0,x+wide,0,Math.floor(x+wide+sl*h),h,Math.floor(x+sl*h),h],'#deffed');
 }
 c.globalAlpha=1;
 for(let j=0;j<w*5;j++){const y=Math.floor(r()**2*h*.082);box(ri(w),y,ri(23)+2,1,at(['#ffffff60','#134b7c48','#f9ffef85','#9df8f071']))}
 if(!mini){dust=Array.from({length:155},()=>[ri(w),ri(h),r()]);school=Array.from({length:16},(_,j)=>[ri(83),ri(36),j%2])}
 function branch(x,y,len,col,hi){
   let dir=ri(2)?1:-1;for(let k=0;k<len;k++){
     x+=ri(4)===0?dir:0;box(x,y-k,2,2,col);if(ri(7)===0){dir*=-1;let d=ri(6)+2;line(x,y-k,x+d*dir,y-k-d,col,2);box(x+d*dir,y-k-d-4,2,6,col);box(x+d*dir,y-k-d-4,2,2,hi)}
   }
   box(x,y-len,2,2,hi)
 }
 // Three silhouettes that frame the open water
 for(let layer=0;layer<3;layer++){
   let shade=['#0c337663','#0c1f4c99','#04112a'][layer],steps=mini?2:4;
   if(id===2)shade=['#28236567','#170f42aa','#090e2a'][layer];
   for(let x=0;x<=w;x+=steps){
     let l=x/w,mountain=(.6+.4*Math.sin(x*.028+layer*3))*.15+.04*Math.cos(x*.115);
     let edge=.49*Math.exp(-l*8)+.55*Math.exp(-(1-l)*12);
     let y=Math.floor(h*(.67+.172*layer-edge-mountain)+ri(6));
     if(layer===2)y+=Math.floor(h*.04);
     box(x,y,steps,h-y,shade);
     if(ri(4)===0)box(x,y-ri(h*.10),steps*3,h*.16,shade);
     if(layer===2){
       box(x,y,steps,ri(7)+2,'#124064');box(x,y,steps,1,id===2?'#824dac':'#23808a');
       if(ri(2)===0){let col=ri(3)===0?['#b74060',pal[6]]:[id===2?'#674396':'#10617b',pal[5]];
       branch(x,y,ri(mini?11:22)+4,...col)}
     }
   }
 }
 if(id===1){
   let x=w*.65,y=h*.70;
   c.save();c.translate(Math.round(x),Math.round(y));c.rotate(-.16);
   poly([-56,0,49,-2,31,15,-35,17],'#100f2b');box(-9,-49,3,53,'#100f2b');box(-29,-38,42,2,'#100f2b');
   poly([-27,-35,-12,-34,-12,-12,-32,-12],'#161232');poly([-5,-32,10,-32,17,-12,-5,-11],'#201432');
   c.restore();
 }
 if(mini){
   if(id===2){for(let x of [35,93,125]){circle(x,32,8,6,'#fa95ea');box(x-9,34,19,2,'#ffd9ed');for(let z=-2;z<=2;z++)line(x+z*3,35,x+z*3+ri(4)-2,44+ri(5),'#dd7cf5')}}
   if(id===0){for(let i=0;i<8;i++){let x=27+ri(w-43),y=22+ri(22);circle(x,y,4,2,'#0a3862');box(x-6,y-2,2,5,'#0a3862')}}
 }
}
function tiles(){
 const parent=$('tiles');
 for(const [i,m] of Reef.courses.entries()){
   const b=document.createElement('button');b.innerHTML='<canvas width="152" height="72" aria-hidden="true"></canvas><div><small>0'+(i+1)+' / '+['CALM','SURGE','RIFT'][i]+'</small><b>'+m.name+'</b></div><span></span>';
   c=b.children[0].getContext('2d');scatter(152,72,i,true);b.onclick=()=>choose(i);parent.appendChild(b);
 }
}
function choose(i){
 if(e.id!==i)course(i);
 document.documentElement.style.setProperty('--course',palettes[i][5]);
 $('which').textContent='0'+(i+1)+' / 03';
 [...$('tiles').children].forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
}
function frame(ms){
 let t=matchMedia('(prefers-reduced-motion:reduce)').matches?0:ms*.001;
 const mobile=innerWidth<670,home=document.body.dataset.view==='home',id=e.id;
 const w=mobile?270:Math.min(920,Math.max(540,Math.round(innerWidth/2.35))),h=Math.round(w*innerHeight/innerWidth);
 if(id!==tile||w!==ww||h!==hh){
   ww=w;hh=h;tile=id;scene=board(w,h);sky.width=w;sky.height=h;c=scene.getContext('2d');scatter(w,h,id);
 }
 c=out;c.drawImage(scene,0,0);
 if(!home)return;
 for(const [x,y,v] of dust)box(x+2*Math.cos(t+v*70),(y+h-(t*v*4)%h)%h,1,1,v>.75?'#faffcaab':'#b8f6ff68');
 const logoY=mobile?$('logo').getBoundingClientRect().bottom:0;
 const gap=mobile?document.querySelector('.headline p').getBoundingClientRect().top-logoY:0;
 const x=Math.floor(w*(mobile?.69:.718)+3*Math.cos(t*.6)),y=Math.floor((mobile?(logoY+gap*.49)*h/innerHeight:h*.418)+3*Math.sin(t*1.37));
 for(const [u,v,k] of school){
   const a=Math.floor(w*.76+u-(t*5%w)),b=Math.floor(h*.17+v+Math.cos(u+t)*2);
   circle(a,b,3+k,1+k,'#0a33619a');box(a+4+k,b-1,2,3,'#0c37619a');
 }
 const z=Math.min(w*(mobile?.57:.34)/187,h*.47/119,mobile?gap*h/innerHeight/120:3);
 c.save();c.translate(x,y);c.scale(z,z);c.rotate(.06+.033*Math.sin(t));
 // Bubbles and the illuminated wake
 for(let i=0;i<22;i++){
   const a=(t*19+i*3.9)%87,X=82+a,Y=-a*.47+14*Math.cos(i*4)+Math.sin(t*2+i)*3;
   c.globalAlpha=.78*(1-a/99);circle(X,Y,2+i%3,2+i%3,'#9bfff1');circle(X,Y,1+i%3,1+i%3,'#12699f');box(X-1,Y-1-i%3,2,1,'#eefffb');
 }
 c.globalAlpha=1;
 const beam=c.createLinearGradient(-226,0,-74,0);beam.addColorStop(0,'#c4fff000');beam.addColorStop(1,'#9bfff79c');
 poly([-79,7,-226,-14,-226,89,-79,15],beam);
 box(81,-5,5,21,'#051b39');let blade=2+Math.round(Math.abs(Math.sin(t*10))*15);
 circle(85,3,3,blade,'#082044');box(84,3-blade,3,blade*2,'#6db5bf');circle(85,3,4,4,'#ffb429');
 c.imageSmoothingEnabled=false;c.drawImage(ship,-93,-59);light(-80,12,35,'#7ffff7',.66);c.restore();
 // Small light-catching bubbles near the nose
 for(let j=0;j<9;j++){
   let a=(t*12+j*13)%122,xx=x-z*91-12*Math.sin(j*8+a*.09),yy=y+22-a;
   c.globalAlpha=.7*(1-a/122);circle(xx,yy,2,2,'#b3fff2');circle(xx,yy,1,1,'#2a81af')
 }
 c.globalAlpha=1;
}
letters();submarine();tiles();choose(0);
return {frame,choose};
})();
