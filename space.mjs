import {Colours} from './colour.mjs'
import {skyline} from './city.mjs'
const $=id=>document.getElementById(id),canvas=$('scene'),c=canvas.getContext('2d',{alpha:false})
const {sin,cos,PI,exp,min,max}=Math, mix=(a,b,t)=>a+(b-a)*t,clip=x=>max(0,min(1,x))
const fx={},view={fold:0,space:0,loop:0,echo:0},history=[]
let beat={},playing=false,started=false,kick=0,clap=0,burst=-20,last=0,drag=0,px=0,py=0,mx=0,my=0,artTime=0
let w,h,dpr,compact=false,windowStart=0,frames=0
const economy=()=>lite.checked||compact
const lite=$('lite'),slow=$('slow')
slow.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
function resize(){
 w=Math.max(2,canvas.clientWidth);h=Math.max(2,canvas.clientHeight);dpr=min(devicePixelRatio,economy()?.8:1.3,Math.sqrt(2150000/(w*h)))
 canvas.width=w*dpr;canvas.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0);history.length=0;
}
resize();new ResizeObserver(resize).observe(canvas);addEventListener('resize',resize);lite.onchange=()=>{compact=false;windowStart=0;resize()}
addEventListener('unframe:beat',({detail:e})=>{
 if(e.timestamp<beat.timestamp){burst=-20;history.length=0}
 beat=e
 if(e.kick)kick=1
 if(e.clap)clap=1
 if(e.drop)burst=e.timestamp
})
addEventListener('unframe:transport',e=>{playing=e.detail;started=true})
addEventListener('unframe:action',({detail:e})=>{
 if(e.action==='kick')kick=1
 if(['snare','clap','hat','wood','air'].includes(e.action))clap=1
 if(e.action==='scratch')artTime+=e.intensity*.037
 if(e.action==='reset'||e.action==='restart'){for(const k in fx)delete fx[k];drag=0;burst=-20;history.length=0}
 else fx[e.action]=['release','cancel'].includes(e.phase)?0:e.intensity
})
let duo=null,turn=0,fold=0
addEventListener('live-control',e=>{duo=e.detail})
let pointer=null
canvas.onpointerdown=e=>{
 if(pointer!=null)return
 pointer=e.pointerId;canvas.setPointerCapture(pointer);control(e,'start')
}
function control(e,phase){
 if(e.pointerId!==pointer)return
 drag=phase==='release'?0:clip((e.offsetY/h-.16)/.56)
 window.UNFRAME.input({action:'filter',intensity:max(.01,drag),phase,source:'flow'})
 if(!drag&&phase==='release')pointer=null
}
canvas.onpointermove=e=>{mx=e.offsetX/w-.5;my=e.offsetY/h-.5;control(e,'update')}
canvas.onlostpointercapture=canvas.onpointerup=e=>control(e,'release')
canvas.onpointerleave=()=>{mx=my=0}
const colours=new Colours()
let palette=colours.value
document.body.style.setProperty('--accent',palette.main)
const cities=skyline(),N=108000,tau=PI*2
const spokes=Array.from({length:8},(_,i)=>[cos(i*tau/8),sin(i*tau/8)])
const bank=Array.from({length:5},()=>new Float32Array(N*6))
const field=document.createElement('canvas'),ctx=field.getContext('2d',{alpha:false})
const halo=document.createElement('canvas'),blur=halo.getContext('2d')
let seed=341,buffer,packed
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),normal=()=>rnd()+rnd()+rnd()+rnd()-2
function put(id,i,x,y,z,color,k){
 const a=bank[id],j=i*6
 a[j]=x;a[j+1]=y;a[j+2]=z
 a[j+3]=(color>>16)*k;a[j+4]=(color>>8&255)*k;a[j+5]=(color&255)*k
}
// Each sample keeps its identity and depth when the score changes shape.
for(let i=0;i<N;i++){
 const t=rnd()*2.2-1.1,q=rnd(),u=normal(),a=3.4*t+2.7*q,s=.39+rnd()*.81
 const x=t*1030+100*sin(2.1*a+3*q)+32*cos(17*q),b=exp(-2*t*t)
 const y=(q-.5)*760+b*(175*sin(5*t+5*q)+80*cos(8*t-7*q)+30*sin(16*t+12*q))+42*sin(a*3+13*q)+u*10
 const ray=i%6===0
 const col=q<.38?0x7292cb:q<.4?0x468fff:q<.426?0xffcc81:q<.56?0xd4e8ff:0x588dca
 const power=s*(.25+.46*sin(q*67+t*5+sin(a*4))**12+exp(-Math.abs(q-.404)*39))
 put(0,i,t*1020,ray?u*8:y*.38-128*t,u,ray?0xfff1d2:col,ray?s*.76:power*.75)
 put(1,i,x,ray?u*(12+74*exp(-t*t*18)):y,u,ray?0xfff4dd:col,ray?s:power*1.35)
 let X,Y,Z,color
 if(i%5<2){
  const angle=t*tau,v=q**.59*1.8,R=(283+17*sin(angle*4)+13*cos(angle*15))*sin(v)
  X=R*cos(angle)+u*5;Y=-216*cos(v)+R*sin(angle)*.38+10*cos(angle*16)*v;Z=sin(angle)*sin(v)
  color=v>1.72||v<.66?0x26ffff:sin(angle*16)>.75?0x008aff:0x0452b2
 }else{
  const k=i%23,v=1.77*k,len=550+400*(.5+.5*cos(k*8)),p=sin(k*.87)
  const angle=17*q+v+sin(q*11+t*3.1)
  X=p*149+sin(7*q+1.4)*q*90+sin(v+q*7)*114*q+sin(q*PI)*(92*cos(angle)*t+42*sin(36*q+t*6+v))+q*18*u
  Y=q*len+t*59*sin(angle)+31*sin(q*24+t*4)+u*3
  Z=cos(v)*.65+t*.3;color=q<.19?0x009dff:q<.43?0x3448fa:q<.63?0x8752e7:0x1af7b1
 }
 put(2,i,.74*X+.67*Y-258,-.67*X+.74*Y-167,Z,color,s*.86)
 const phase=t*PI,ang=phase+u*.48,z=cos(phase*3+u*1.8),R=(390+170*sin(ang*3+q*3)+u*62+69*cos(phase*4+q*4))/(1.17+.28*z)
 const xx=R*cos(ang)*1.48+u*93
 put(3,i,xx*.78+u*11,(R*sin(ang)*.95-.29*xx+z*131)*.78+50,z, z<-.3?0xb7baff:0x686ee5,s*(.63-.36*z))
 put(4,i,980*t+u*35,sin(t*5+u)*201+u*110+42*sin(16*t+u)+normal()*14,u*.42,0xffdb14,s*.89)
}
const names=['AUTO','DRIFT','TIDE','PULSE','COIL','STRIKE']
let choice=0
const buttons=names.map((name,i)=>{
 const b=document.createElement('button');b.textContent=i+' '+name;b.onclick=()=>pick(i);$('looks').appendChild(b);return b
})
function pick(i){choice=i;buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));burst=-20;wake()}
let idle
function wake(){
 document.body.classList.remove('quiet');clearTimeout(idle)
 if(playing)idle=setTimeout(()=>{
  if(!document.querySelector('details').open&&!document.querySelector(':focus-visible')&&!document.querySelector('#pads .on')&&pointer==null)document.body.classList.add('quiet')
  else wake()
 },3400)
}
for(const name of ['pointermove','pointerdown','keydown','unframe:transport','focusin'])addEventListener(name,wake)
addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[0-5]$/.test(e.key))pick(+e.key)})
pick(/^#[1-5]$/.test(location.hash)?Number(location.hash.slice(1)):0)
let current=choice?choice-1:0,previous=current,transition=1
const smooth=x=>x*x*(3-2*x)
function score(time){
 const bar=(beat.bar||1)-1
 let result=choice?choice-1:bar<7?0:bar<15?1:bar<25?2:bar<32?3:bar<36?4:bar<42?3:bar<48?2:bar<56?1:bar<61?2:0
 if(time-burst>=0&&time-burst<5.7)result=4
 if(fx.build)result=3
 return result
}
function drawCloud(t,m,low){
 const width=min(canvas.width,economy()?790:1330),height=min(canvas.height,Math.round(width*h/w),economy()?880:1340)
 if(field.width!==width||field.height!==height){
  field.width=width;field.height=height;buffer=ctx.createImageData(width,height);packed=new Uint32Array(buffer.data.buffer)
  halo.width=width>>2;halo.height=height>>2
 }
 const pixels=buffer.data;pixels.fill(0)
 const A=bank[previous],B=bank[current],k=smooth(transition),j=1-k
 const accent=bank[current===2?3:2],tide=bank[current===1?0:1]
 const free=1-(current===4?k:0)-(previous===4?j:0)
 const e=view.echo*.48*free,palm=view.space*.45*free,base=1-e-palm
 const scale=min(width/1410,height/1020),depth=.065+view.space*.23
 const dx=width*.5,dy=height*.478
 const f=view.fold,amp=(1-f*.76),intensity=m*(kick*.06+low*.11)
 const jelly=(previous===2?j:0)+(current===2?k:0),coil=(previous===3?j:0)+(current===3?k:0)
 const angle=turn+m*(.045*sin(t*.71)+coil*.44*sin(t*.41)+px*.13),ca=cos(angle),sa=sin(angle)
 const radial=(1+intensity+view.space*.16)*(1-.18*view.fold)
 const count=economy()?39000:N,light=(economy()?1.33:1.04)*(1+clap*.19)
 const sway=sin(t*.72)*m,spin=cos(t*.65)*m
 for(let i=0;i<count*6;i+=6){
  const z=j*A[i+2]+k*B[i+2]
  let x=j*A[i]+k*B[i],y=j*A[i+1]+k*B[i+1]
  if(e+palm>.002){
   x=base*x+e*accent[i]+palm*tide[i]
   y=base*y+e*accent[i+1]+palm*tide[i+1]
  }
  const a=sin(.009*x+t*1.4+.006*y),b=sin(.012*y-t*1.2+z)
  x+=z*(sway*55+px*130*m)+b*(12+34*jelly)*m
  y+=z*(spin*24+py*90*m)+a*(18+22*low)*m
  if(fold>.001){
   const f=fold*.84,r=(x*.44+395)*(1+kick*.08*m)
   const ray=spokes[(i/6)&7],u=ray[0],v=ray[1],side=y*.42*(i%12?1:-1)
   x=mix(x,u*r-v*side,f);y=mix(y,v*r+u*side,f)
  }
  const p=scale*radial/max(.52,1+z*depth*amp)
  let X=dx+(ca*x-sa*y)*p,Y=dy+(sa*x+ca*y)*p*amp
  if(view.loop>.01)X+=((Y/(height*.085)|0)%2?1:-1)*view.loop*width*(.036+kick*.03)
  const ix=Math.floor(X),iy=Math.floor(Y)
  if(ix<1||ix>=width-2||iy<1||iy>=height-2)continue
  const pos=(ix+iy*width)*4
  const lum=light*(.74+.23*b+.19*low)
  const red=((j*A[i+3]+k*B[i+3])*base+e*accent[i+3]+palm*tide[i+3])*lum,green=((j*A[i+4]+k*B[i+4])*base+e*accent[i+4]+palm*tide[i+4])*lum,blue=((j*A[i+5]+k*B[i+5])*base+e*accent[i+5]+palm*tide[i+5])*lum
  const u=X-ix,v=Y-iy
  for(let n=0;n<4;n++){
   const off=pos+(n&1?4:0)+(n>1?width*4:0),weight=(n&1?u:1-u)*(n>1?v:1-v)*1.85
   pixels[off]+=red*weight;pixels[off+1]+=green*weight;pixels[off+2]+=blue*weight
  }
  if(coil>.15&&i%18===0){
   const delta=(b>0?4:-4)+(a>0?4*width:-4*width)
   for(let l=1;l<4;l++){const off=pos+delta*l;pixels[off]+=red*coil*.48;pixels[off+1]+=green*coil*.48;pixels[off+2]+=blue*coil*.48}
  }
 }
 const rgb=palette.lut
 for(let n=0;n<packed.length;n++){
  const i=n<<2
  packed[n]=rgb[pixels[i]+pixels[i+1]+pixels[i+2]]
 }
 ctx.putImageData(buffer,0,0)
 blur.drawImage(field,0,0,halo.width,halo.height)
}
function star(x,y,r,color){
 c.fillStyle=color;c.beginPath();c.moveTo(x,y-r)
 for(let i=0;i<4;i++){const a=i*PI/2;c.lineTo(x+r*.075*cos(a-.76),y+r*.075*sin(a-.76));c.lineTo(x+r*cos(a),y+r*sin(a))}
 c.fill()
}
function strike(t,v,m){
 c.save();c.globalAlpha=v;c.translate(w*.5,h*.478);c.scale(w/1920,h/1080)
 c.rotate(.05*m*sin(t*.52))
 for(let i=0;i<14;i++){
  c.save();c.rotate(.74*sin(37*i+2)+PI*(i%2)+.07*sin(t+i)*m)
  const d=490+173*sin(i*7)+70*kick*m
  c.fillStyle=i%4?'#060711':palette.main
  c.beginPath();c.moveTo(d,0);c.lineTo(1400,-180);c.lineTo(1400,65);c.fill();c.restore()
 }
 c.restore()
}
function paint(now,t,m){
 const k=smooth(transition),weight=i=>(previous===i?1-k:0)+(current===i?k:0)
 const city=weight(0),paper=weight(4),water=weight(1),glint=city+water
 c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#030305';c.fillRect(0,0,w,h)
 if(city>.001){
  const s=max(w/1920,h/1080)*1.12
  for(let i=0;i<2;i++){
   c.globalAlpha=city*(i?.70:.58)
   const z=s*(1+i*.054+(.022*sin(t*.22)+kick*.008)*m+view.space*.05*i)
   c.drawImage(cities[i],w*.5-960*z+(px*80+sin(t*.33)*24)*(i+.45)*m,h*.48-540*z+(py*34+cos(t*.45)*9)*m*(i+1),1920*z,1080*z)
  }
  c.globalCompositeOperation='multiply';c.globalAlpha=city;c.fillStyle=palette.city;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
 }
 if(paper>.001){c.fillStyle='#040405';c.globalAlpha=paper;c.fillRect(0,0,w,h);strike(t,paper,m)}
 drawCloud(t,m,clip((beat.low||0)*4))
 c.globalCompositeOperation='lighter'
 if(view.echo>.02){
  if(!history.length||now-history.at(-1).time>80){
   const layer=history.length>=10?history.shift().layer:document.createElement('canvas')
   layer.width=halo.width;layer.height=halo.height;layer.getContext('2d').drawImage(halo,0,0);history.push({layer,time:now})
  }
  for(let i=1;i<=3;i++){
   const trail=history.findLast(p=>now-p.time>=i*30000/(beat.bpm||128))
   if(trail){c.globalAlpha=view.echo*.67;c.drawImage(trail.layer,i*w*.043,-h*i*.04,w,h)}
  }
 }else history.length=0
 c.globalAlpha=1;c.drawImage(field,0,0,w,h)
 c.globalAlpha=.55;c.drawImage(halo,0,0,w,h)
 if(weight(2)>.03){
  c.save();c.translate(w/2,h*.478);const S=min(w/1410,h/1020)
  c.scale(S,S*(1-view.fold*.76))
  c.globalAlpha=weight(2)*.49*(1-.65*view.space)
  c.rotate(-.74+.03*sin(t));c.translate(-70,-291)
  for(let n=0;n<34;n++){
   c.beginPath()
   for(let j=0;j<=65;j++){
    const u=j/65,v=n/17-1
    c.lineTo(v*192+sin(u*8+t+n*.5)*u*85+sin(u*13+t)*21,u*(650+210*cos(4*n)))
   }
   c.strokeStyle=n%4?palette.main+'77':palette.light+'aa';c.lineWidth=n%4?.9:1.55;c.stroke()
  }
  c.restore()
 }
 if(glint>.01){
  c.globalAlpha=glint*.76
  const x=w*.5+px*w*.06,y=h*.478,r=min(w,h)*.42
  const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,palette.light);glow.addColorStop(.14,palette.main+'99');glow.addColorStop(1,palette.main+'00')
  c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r)
  const beam=c.createLinearGradient(x,y-r,x,y+r)
  beam.addColorStop(0,palette.main+'00');beam.addColorStop(.5,palette.light);beam.addColorStop(1,palette.main+'00')
  c.fillStyle=beam;c.fillRect(x-1,y-r,2,r*2)
  star(x,y,r*(.11+kick*.05*m),palette.light)
 }
 c.globalCompositeOperation='source-over'
 if(paper>.01){
  c.globalAlpha=paper
  star(w*.5,h*.478,min(w,h)*(.33+kick*.11*m),palette.main)
  for(let i=0;i<7;i++){
   c.save();c.translate(w*(.5+.39*cos(i*11)),h*(.47+.31*sin(i*17+.45)));c.rotate(i+t*.24);const d=min(w,h)*(.03+.01*cos(i*3))
   c.fillStyle=palette.main;c.fillRect(-d,-d,2*d,2*d);star(0,0,d,'#fff');c.restore()
  }
 }
 c.globalAlpha=1
}
function frame(now){
 requestAnimationFrame(frame)
 const dt=min(.12,(now-last)/1000)
 if(dt<(lite.checked?1/32:1/65))return
 last=now;frames++
 if(now-windowStart>2000){
  if(windowStart&&!economy()&&!document.hidden&&frames*1000/(now-windowStart)<29){compact=true;resize();canvas.dataset.adapted='true'}
  windowStart=now;frames=0
 }
 const time=(beat.timestamp||0)+min(.16,max(0,window.UNFRAME.clock()-(beat.audioTime||0)))
 const m=slow.checked?.23:1
 if(!started||playing){artTime+=dt*m;kick*=exp(-dt*7);clap*=exp(-dt*6)}
 const next=score(time)
 if(next!==current){if(transition>.5)previous=current;current=next;transition=0}
 transition=min(1,transition+dt*(slow.checked?.53:current===4?2.45:choice||fx.build?1.55:.57))
 const follow=1-exp(-dt*7)
 const targetAngle=duo?duo.angle:Math.round(turn/tau)*tau
 turn+=(targetAngle-turn)*(1-exp(-dt*(slow.checked?4:12)))
 fold+=((duo?.open||0)-fold)*follow
 px+=follow*(mx-px);py+=follow*(my-py)
 for(const key of ['fold','space','echo','loop']){
  const target=key==='fold'?max(drag,fx.filter||0):(fx[key]||0)
  view[key]+=(target-view[key])*follow
 }
 if(colours.update(beat,time,burst,slow.checked)){
  palette=colours.value
  document.body.style.setProperty('--accent',palette.main)
 }
 canvas.dataset.palette=palette.name
 paint(now,artTime,m)
 $('mode').textContent=(choice?'':'AUTO · ')+names[current+1]
 canvas.dataset.frame=String(Math.round(now))
}
requestAnimationFrame(frame)
