// Pixel artwork drawn for this game. Only the scenery is cached. No downloads.
'use strict';
function makeOcean(canvas){
 const ctx=canvas.getContext('2d'),T=40,W=600,H=360,cache=document.createElement('canvas');
 cache.width=W;cache.height=H;
 let c=ctx,last=-1,fish=[],flakes=[];
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 function oval(x,y,w,h,col){
   for(let i=-h;i<=h;i++){
     const wide=Math.round(w*Math.sqrt(Math.max(0,1-i*i/(h*h))));
     box(x-wide,y+i,2*wide+1,1,col)
   }
 }
 function glow(x,y,r,hue,strength=.35){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hue);g.addColorStop(1,hue+'00');
   c.save();c.globalAlpha=strength;box(x-r,y-r,r*2,r*2,g);c.restore();
 }
 function line(x,y,X,Y,col,n=1){
   let m=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
   for(let i=0;i<=m;i++)box(x+(X-x)*i/m,y+(Y-y)*i/m,n,n,col);
 }
 function build(e){
   c=cache.getContext('2d');last=e.id;
   const r=Reef.random(451+last),ri=n=>Math.floor(r()*n),pick=a=>a[ri(a.length)];
   const sky=c.createLinearGradient(0,0,0,H);e.sea.forEach((col,i)=>sky.addColorStop(i/3,col));box(0,0,W,H,sky);
   glow(227,-30,320,e.accent,.45);
   for(let i=0;i<34;i++){
     const x=ri(780)-100,w=3+ri(61);
     for(let y=0;y<300;y+=3){
       c.globalAlpha=.01+.035*(1-y/300);box(x-y*.48,y,w,3,'#b2ffff');
     }
   }
   c.globalAlpha=1;
   for(let i=0;i<490;i++)box(ri(W),ri(24)**2/28,3+ri(35),1,pick(['#96f9ff40','#e8fffa29','#18295a26']));
   for(let i=0;i<3;i++){
     for(let x=0;x<W;x+=4){
       let y=175+i*48+50*Math.cos(x*.021+i*2)+17*Math.sin(x*.057+i*3)+ri(10);
       box(x,y,4,H,['#0c27503d','#07193455','#030f255e'][i]);
       if(r()<.22)box(x+2,y-ri(42),5,50,'#0a203651');
     }
   }
   if(e.id===1){
     for(let x=44;x<586;x+=122){box(x,120,7,210,'#0b1934ad');box(x-8,122,24,4,'#0f213dbb');
       for(let j=0;j<122;j++)box(x+j,125+33*Math.sin(j*.0258),1,2,'#0c203cad');
     }
   }
   fish=Array.from({length:26},()=>[ri(W),26+ri(276),.5+r(),r()<.5?-1:1]);
   flakes=Array.from({length:124},()=>[ri(W),ri(H),r()]);
   const rock=(x,y)=>x>=0&&x<15&&y>=0&&y<9&&e.grid[x+y*15]==='#';
   function coral(x,y,height,palette){
     let side=ri(2)?1:-1;
     for(let k=0;k<height;k++){
       if(ri(5)===0)x+=side;
       box(x,y-k,2,2,palette[0]);box(x,y-k,1,1,palette[1]);
       if(k>2&&ri(4)===0){
         side*=-1;const b=2+ri(5);
         line(x,y-k,x+side*b,y-k-b+1,palette[0],2);box(x+side*b,y-k-b-2,2,4,palette[0]);box(x+side*b,y-k-b-2,2,1,palette[1]);
       }
     }
   }
   for(let x=0;x<W;x+=4){
     const h=3+ri(4)+Math.sin(x/29)*2;
     box(x,H-h,4,15,'#061227');if(r()<.25)coral(x,H-h,4+ri(12),['#0b4161','#16637a']);
   }
   for(let j=0;j<e.grid.length;j++)if(e.grid[j]==='#'){
     const X=j%15,Y=Math.floor(j/15),x=X*T,y=Y*T,top=!rock(X,Y-1),base=!rock(X,Y+1);
     const surf=e.id===2?['#8164b5','#ba8bd3','#533e82']:['#237995','#43aabb','#214a71'];
     box(x,y,T,T,'#06132a');
     for(let k=0;k<6;k++)for(let v=0;v<6;v++){
       const w=4+ri(4),xx=x+k*6+1,yy=y+v*6+1;
       const fill=pick(['#102144','#0a203d','#17365b','#132c4d']);
       box(xx,yy,w,5+ri(3),fill);box(xx,yy,w-1,1,'#25436a');
       if(ri(3)===0)box(xx+1,yy+3,2,1,'#326183');
     }
     if(!rock(X-1,Y))for(let i=0;i<40;i+=4)box(x,y+i,2+ri(3),4,'#295076');
     if(!rock(X+1,Y))for(let i=0;i<40;i+=5)box(x+35+ri(3),y+i,4,5,'#06142d');
     if(base)for(let i=0;i<40;i+=4)box(x+i,y+32+ri(4),4,5+ri(8),'#06142d');
     if(top){
       for(let i=0;i<40;i+=4){
         let a=y-2+ri(4);box(x+i,a,4,5+ri(9),surf[2]);box(x+i,a,4,3+ri(4),surf[0]);box(x+i,a,4,1,surf[1]);
       }
       for(let i=0;i<4;i++)coral(x+7+ri(25),y+1,3+ri(11),pick([[surf[0],surf[1]],['#d96768','#ffa975'],['#247f89','#5acdbe']]));
     }
   }
   c=ctx;
 }
 function mine(x,y,t){
   glow(x,y,26,'#ff4266',.36+.09*Math.sin(t*4));
   for(let j=0;j<4;j++)box(x-1+Math.sin(j+t)*1.8,y+10+j*3,2,2,'#507297');
   for(let i=0;i<8;i++){
     let a=i*Math.PI*.25;
     line(x+6*Math.cos(a)-1,y+6*Math.sin(a)-1,x+12*Math.cos(a)-1,y+12*Math.sin(a)-1,'#1a1028',3);
     box(x+12*Math.cos(a)-1,y+12*Math.sin(a)-1,3,3,'#f66073');
   }
   oval(x,y,10,10,'#110f25');oval(x,y,8,8,'#962447');oval(x-1,y-1,7,7,'#431736');
   box(x-6,y-5,4,2,'#de5669');box(x-3,y-7,5,1,'#ff7b70');
   box(x-6,y-2,13,5,'#190e21');box(x-5,y-1,3,3,'#ff4b62');box(x+3,y-1,3,3,'#ff4b62');
   box(x-4,y,2,1,'#fff3b9');box(x+3,y,2,1,'#fff3b9');box(x-2,y+4,5,1,'#e7415f');
 }
 function coin(x,y,t){
   const w=3+Math.round(6*Math.abs(Math.cos(t*1.8)));y+=2*Math.sin(3*t);
   glow(x,y,32,'#ffb519',.35);oval(x,y+1,w+1,11,'#472a2c');
   oval(x,y,w,10,'#ff9619');oval(x-1,y-1,w,9,'#ffda46');oval(x,y,w-2,7,'#bf6216');
   oval(x+1,y,w-3,6,'#ffa52d');box(x-1,y-4,2,9,'#fff787');box(x-2,y-8,4,1,'#ffffba');
   if(Math.sin(t*3)>.35){box(x+8,y-10,7,1,'#fffacd');box(x+11,y-13,1,7,'#fffacd')}
 }
 function boat(x,y,f,t){
   c.save();c.translate(Math.round(x),Math.round(y));c.scale(f,1);
   for(let i=0;i<54;i++){
     const h=3+i*.3; c.globalAlpha=(1-i/54)*.24;
     box(13+i,-h+2,1,h*2,'#b7f7ff');
   }
   c.globalAlpha=1;glow(0,0,32,'#ffcc49',.15);
   box(-7,-12,12,5,'#091329');box(-6,-11,10,4,'#ff9625');
   box(-3,-16,3,6,'#162440');box(-2,-16,6,2,'#a4c3d7');box(3,-16,2,2,'#ff5c45');
   box(-17,-5,5,11,'#10233a');box(-16,-8,4,15,'#de6724');box(-16,-6,2,9,'#ffba31');
   box(-20,-1,5,3,'#0b162e');const h=1+Math.round(Math.abs(Math.sin(14*t))*5);box(-20,-h,2,2*h+1,'#819faf');
   oval(0,0,16,10,'#08152a');oval(0,0,15,9,'#cc5823');oval(0,-1,15,8,'#ff991c');oval(0,-3,13,6,'#ffd247');
   box(-8,-8,13,2,'#fffaa2');box(-10,5,18,2,'#ed7725');box(-6,8,12,2,'#192838');
   for(let i=0;i<3;i++)box(-10+i*3,-2,2,5,'#714025');
   oval(7,-1,7,7,'#552c25');oval(7,-1,6,6,'#fff0a4');oval(7,-1,5,5,'#17304a');oval(7,-2,4,4,'#1d85ad');
   box(5,-5,4,2,'#83fff1');box(4,-4,2,3,'#c9fffa');box(9,0,2,2,'#53c2d6');box(14,1,3,3,'#fffada');
   for(let i=0;i<7;i++){const z=(i*4+t*20)%29;box(-23-z,4*Math.sin(z*.64+i)-z*.25,i%2+1,2,'#b3eeff95')}
   c.restore();
 }
 const X=p=>p%15*T+20,Y=p=>Math.floor(p/15)*T+20;
 return function render(e,s,startState,via,elapsed,facing,clock,trail,grid,fx,ghost){
   if(e.id!==last)build(e);
   const t=clock/1000,a=e.unpack(s),old=e.unpack(startState);
   c.drawImage(cache,0,0);
   for(const [u,v,w,f] of fish){
     const x=(u+1200+(t*7*w%640)*f)%640-20,y=v+Math.sin(t*w)*3;
     oval(x,y,4,2,'#061d376b');box(x-f*5,y-2,2,5,'#061d376b');box(x+f*2,y-1,1,1,'#9adec17a');
   }
   for(const [x,y,w] of flakes)box(x+Math.sin(t*w)*4,(y+360-(t*7*w)%360)%360,1,1+w,'#c2f8ff77');
   if(grid)for(let j=0;j<135;j++){box(X(j)-20,Y(j)-20,40,1,'#80d4ea26');box(X(j)-20,Y(j)-20,1,40,'#80d4ea26')}
   for(let i=0;i<trail.length;i++)box(X(trail[i])-1,Y(trail[i])-1,3,3,'#74f4dc99');
   for(let i=0;i<135;i++){
     const x=X(i),y=Y(i),token=e.grid[i];
     if(token==='!')mine(x,y+Math.sin(t*2+x),t);
     if(token==='o'&&!(a.mask&(1<<e.coins.indexOf(i))))coin(x,y,t+i);
     const d=e.flow(i,a.time);
     if(d>=0){
       glow(x,y,21,'#33cfff',.36);
       c.save();c.translate(x,y);c.rotate([0,-1,1,2][d]*Math.PI/2);
       for(let z=-10;z<=4;z+=7){
         const xx=z+(t*8)%7;
         line(xx-4,-6,xx+1,0,'#6edcfe',2);line(xx+1,0,xx-4,6,'#6edcfe',2);
       }c.restore();
     }
     if(i===e.dock){
       const open=a.mask===7,L=open?'#74ffd2':'#71c8e7';glow(x,y,32,L,open?.6:.25);
       for(let j of [-1,1]){
         box(x-11,y+j*15-3,31,7,'#06162f');box(x-10,y+j*15-2,30,4,'#387599');box(x-7,y+j*15-1,22,2,L);
         box(x-12,y+j*13-3,5,7,'#1e3b55');box(x-11,y+j*13-1,3,3,L);
       }
       box(x+12,y-13,8,26,'#122947');for(let z=-11;z<13;z+=6)box(x+13,y+z,4,3,L);
       if(!open){
        box(x-4,y-7,8,7,L);box(x-2,y-5,4,5,'#1c4562');box(x-6,y-1,12,9,L);box(x-1,y+1,2,4,'#163047');
       }else{line(x-4,y-5,x+1,y,L,2);line(x+1,y,x-4,y+5,L,2)}
     }
   }
   const f=Math.min(1,elapsed/156),lerp=(v,w,k)=>v+(w-v)*k;
   if(e.jelly(a.time)>=0){
     const p=e.jelly(a.time),q=e.jelly(old.time),x=X(p),y=lerp(Y(q),Y(p),f);
     glow(x,y,26,'#ff56e8',.55);oval(x,y-3,10,8,'#d855d7');oval(x,y-5,8,5,'#ff90d9');
     box(x-11,y,23,3,'#fdb6f8');for(let i=-2;i<=2;i++)for(let j=0;j<10;j++)box(x+4*i+Math.sin(j*.5+t*4+i),y+3+j,2,1,'#f178e5');
     box(x-4,y-6,5,2,'#ffe8fa');
     box(X(e.jelly(a.time+1))-3,Y(e.jelly(a.time+1)),7,2,'#fc8dda');
   }
   const mid=via==null?a.pos:via;
   function interp(get){
     if(mid===a.pos)return lerp(get(old.pos),get(a.pos),f);
     return f<.5?lerp(get(old.pos),get(mid),2*f):lerp(get(mid),get(a.pos),2*f-1)
   }
   if(ghost&&ghost.pos!==a.pos){
     const x=X(ghost.pos),y=Y(ghost.pos);c.save();c.globalAlpha=.65;
     glow(x,y,22,'#61fff0',.44);oval(x,y,14,8,'#83fffb');oval(x,y,12,6,'#147ba1');
     oval(x+6*ghost.f,y-1,4,4,'#9dfdfd');box(x-3,y-11,5,4,'#83fffb');
     box(x-ghost.f*16-1,y-5,3,11,'#96ffff');c.restore();
   }
   boat(interp(X),interp(Y)+Math.sin(t*3)*1.2,facing,t);
   if(fx&&elapsed<660){
     const k=Math.max(0,(elapsed-75)/585);
     for(let i=0;i<20;i++){let angle=i*2.4,d=(6+29*k)*(.6+.4*Math.sin(3*i));box(X(a.pos)+d*Math.cos(angle),Y(a.pos)+d*Math.sin(angle)-12*k,3-2*k,3-2*k,fx)}
   }
 };
}
