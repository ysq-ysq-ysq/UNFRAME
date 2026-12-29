export function skyline(){
const C=document.createElement('canvas');C.width=1920;C.height=1080
const g=C.getContext('2d')
const {sin,cos,PI,exp,sqrt,abs,floor,pow,min,max}=Math
let seed=100
function r(){return ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const ran=(a,b)=>a+r()*(b-a),mix=(a,b,t)=>a+(b-a)*t,cl=x=>max(0,min(1,x))
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function line(x,y,X,Y,c,l=1){g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function path(p,c){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill()}
function gradient(x,y,X,Y,...cs){let q=g.createLinearGradient(x,y,X,Y);cs.forEach((v,i)=>q.addColorStop(i/(cs.length-1),v));return q}
function glow(x,y,w,h,color,amt=1){
 g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='lighter';g.globalAlpha*=amt
 const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,color);q.addColorStop(.4,color+'55');q.addColorStop(1,color+'00');rect(-1,-1,2,2,q);g.restore()
}
function city(top){
 g.save();g.scale(1,top?-1:1)
 for(let row=0;row<8;row++){
  const scale=pow(1.48,row),pitch=scale*1.1
  const colors=top?['#c98492','#a66a82','#84587c','#634c76','#36325a','#1a2052','#0c1130','#05081d']:['#82658b','#615581','#364484','#2a3376','#171e56','#101746','#080f32','#060b1e']
  const edge=top?'#ffad76':'#40baff'
  const luminous=top?['#ffc997','#fa8360','#ffa742','#eb6492']:['#88dfff','#30c5ff','#4668ff','#fd588c']
  let x=-1390
  while(x<1450){
   const w=ran(7,22)*scale,d=ran(.15,.43)*w
   let y=135+row*row*13+ran(0,45)*scale*.39-abs(x-80)*.107+(top?33:0)
   if(row>1&&r()<.21)y-=ran(28,78)*sqrt(scale)
   if(abs(x)<450)y+=45
   if(row>=6)y+=abs(x)<780?240:0
   const color=colors[row]
   const rise=(x>70?-1:1)*d*.19
   const start=x<70?x+w:x
   const end=start+(x<70?d:-d)
   rect(x,y,w,1500,color)
   if(r()<.7){
    const lift=ran(.03,.24)*w
    rect(x+w*.14,y-lift,w*.67,lift+1,color)
    if(r()<.5){
     line(x+w*.56,y-lift,x+w*.56,y-w*.62,color,max(1,scale*.26))
     rect(x+w*.56,y-w*.62,1.8,1.8,'#ff553a')
    }
   }
   path([start,y,end,y+abs(rise),end,1200,start,1200],gradient(start,y,end,y,color,top?'#f895695e':'#167fff55'))
   line(start,y,end,y+abs(rise),edge,ran(.25,1.5))
   const light=r()
   if(row>=2){
    for(let i=x+pitch*.45;i<x+w;i+=pitch){
     if(r()<.36)rect(i,y,pitch*.45,800,r()<.5?'#02091e39':'#e0e5ff0a')
     for(let j=y+pitch;j<min(850,y+370);j+=pitch*1.42){
      if(r()>.12+light*.23)continue
      g.globalAlpha=ran(.18,.84)
      rect(i,j,pitch*.57,pitch*ran(.17,.85),luminous[floor(r()*4)])
     }
    }
    g.globalAlpha=1
    if(r()<.15)rect(x+w*.08,y+w*.16,max(1,pitch*.23),w*ran(.3,1.6),edge)
    if(r()<.36){
     for(let j=0;j<3;j++)line(x,y+w*.14+j*pitch,x+w,y+w*.14+j*pitch,'#050a2566',pitch*.42)
    }
   }
   if(row>3&&r()<.24)glow(start,y,w*.55,w*.55,top?'#ff6a3a':'#1256ff',.45)
   x+=w+ran(-.1,.38)*w
  }
  if(row<5)glow(225,200+row*40,1250,170,top?'#fe572f':'#224dff',.11)
 }
 g.restore()
}
function A(){
 g.save();g.translate(960,540);g.rotate(-.16)
 if(layer===1)rect(-1500,-1200,3000,2400,gradient(0,-510,0,490,'#301e4e','#b45277','#f88c83','#fec098','#9191c4','#1746b6','#090e41'))
 if(layer===1)glow(240,-65,600,190,'#ffae54',.55)
 for(let i=0;i<(layer===1?410:0);i++){
  const x=ran(-1300,1230),y=ran(-270,280),w=ran(30,520)
  g.globalAlpha=ran(.02,.18)
  path([x,y,x+w,y-ran(0,12),x+w*.37,y+ran(1,11)],r()<.4?'#fbe8cd':'#7a3580')
 }
 g.globalAlpha=1
 if(layer!==2){city(true);city(false)}
 if(layer!==1){
 for(let i=0;i<2;i++){
  g.save();if(i)g.rotate(PI)
  g.translate(-1180,120);g.rotate(.052)
  const color=i?'#190f29':'#070a24'
  path([0,-95,1010,7,1010,17,0,99],color)
  path([0,-95,1010,7,1000,9,0,-36],i?'#61304b':'#152b63')
  for(let j=0;j<31;j++){
   let x=1010*(1-pow(.915,j)),d=1-x/1010
   line(x,-104*d+7,x,-145*d+6,color,3*d+1)
   if(j%4===0){
    line(x,-100*d+7,x,-260*d+5,color,4*d+.5)
    line(x,-260*d+5,x+43*d,-262*d+5,color,6*d+.5)
    glow(x+43*d,-262*d+5,35*d,26*d,'#ffa052',.73)
   }
   if(j%6===1)path([x,78*d,x+48*d,77*d,x+23*d,870,x-63*d,870],color)
  }
  for(const [dy,c] of [[-145,color],[-95,'#ff7952'],[-87,'#ffcd90'],[70,'#224ddd']])line(0,dy,1010,8,c,dy===-145?2:3)
  g.restore()
 }
 }
 for(let i=0;i<52;i++){
  const x=ran(-1280,1280),y=ran(-560,630)
  if(abs(y)>224)line(x,y,x+ran(12,115),y-ran(0,5),r()<.55?'#ff466480':'#008bff96',ran(.4,2.4))
 }
 g.restore()
}


let layer=1;A()
const sky=document.createElement('canvas');sky.width=C.width;sky.height=C.height;sky.getContext('2d').drawImage(C,0,0)
g.clearRect(0,0,C.width,C.height);layer=2;A()
return [sky,C]
}