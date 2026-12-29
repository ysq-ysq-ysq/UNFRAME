const tau=2*Math.PI, sin=Math.sin, exp=Math.exp
export function samples(sr){
 let seed=8127,last=0,mid=0
 const bank={}, noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
 function make(name,d,fn){
  bank[name]=Float32Array.from({length:Math.floor(d*sr)},(_,i)=>{
   const t=i/sr
   return fn(t)*Math.min(1,i/32,(d-t)*120)
  })
 }
 make('kick',.4,t=>.84*Math.tanh(1.7*sin(tau*(49*t+2.55*(1-exp(-65*t))))*exp(-10*t))+.09*noise()*exp(-240*t))
 for(let [name,d,k] of [['hat',.09,53],['open',.29,14],['clap',.32,21],['air',.6,6]]){
  make(name,d,t=>{
   let n=noise(),h=n-last;last=n;mid+=.38*(n-mid)
   if(name==='clap')return .49*mid*(t<.032?exp(-160*(t%.011)):exp(-k*(t-.032)))
   return .18*h*exp(-k*t)
  })
 }
 make('wood',.12,t=>.21*exp(-39*t)*(sin(1850*t+2*sin(821*t))+.4*sin(4150*t)))
 for(let m=28;m<=88;m++){
  const w=tau*440*2**((m-69)/12)
  if(m<48)make('b'+m,.32,t=>.49*Math.tanh((sin(w*t)+.32*sin(2*w*t)+.21*exp(-18*t)*sin(3*w*t))*1.55)*exp(-5*t))
  else{
   make('p'+m,.56,t=>.24*Math.min(1,t*260)*exp(-8*t)*(sin(w*t+1.6*exp(-24*t)*sin(w*2*t))+.32*sin(w*1.004*t)))
   make('c'+m,.45,t=>.082*Math.min(1,t*110)*exp(-9*t)*(sin(w*t)+.64*sin(.996*w*t)+.33*sin(w*2*t)))
  }
 }
 make('snare',.23,t=>(.62*noise()+.44*sin(tau*186*t))*exp(-19*t))
 return bank
}
export class Deck{
 constructor(sr,bank,emit=()=>{}){
  this.sr=sr;this.bank=bank;this.emit=emit;this.bpm=128;this.volume=this.vol=.58
  this.restart()
 }
 restart(){
  this.mid=this.band=this.n=this.next=this.step=this.low=this.high=this.lp=this.tail=this.duck=0
  this.voices=[];this.mix={width:.5,filter:0,echo:0,space:0,build:0}
  this.disc=new Float32Array(this.sr*2)
  this.lines=[.36,.037,.053,.079,.097].map(d=>({a:new Float32Array(Math.round(this.sr*d)),i:0,h:0}))
  this.reset()
 }
 reset(){this.touchUntil=this.rate=this.targetRate=this.blend=this.head=this.jog=0;this.fx={};this.loop=null;this.drop=-1;this.cool=0;this.start=0}
 action({action:a,phase:p,intensity:x=1}){
  if(a==='scratch'&&this.n>this.sr*.09){
   if(this.blend<.01)this.head=Math.max(0,this.n-this.sr*.32)
   this.targetRate=Math.max(-3,Math.min(3,x));this.touchUntil=this.n+this.sr*.19;return
  }
  if(a==='jog'){this.jog=Math.sign(x)*.09;return}
  if(['kick','snare','clap','hat','wood','air'].includes(a)){this.hit(a,.32+.97*x);return}
  x=Math.max(0,Math.min(1,x))
  if(a==='reset')return this.reset()
  if(a==='volume'){this.volume=x;return}
  if(a==='tempo'){this.bpm=Math.round(126+6*x);return}
  if(p==='cancel'||p==='release'){
   if(a==='build'&&this.fx.build&&p==='release'&&this.n-this.start>=.3*this.sr){
    this.drop=Math.ceil(this.step/4)*4;this.cool=this.drop+32
   }
   delete this.fx[a];return
  }
  if(a==='build'){
   if(this.step<this.cool)return
   if(p==='start')this.start=this.n
   else if(!this.fx.build)return
  }
  if(a==='loop'&&!this.step)return
  this.fx[a]=x
 }
 hit(id,g=1,pan=0){
  if(id[0]==='b')for(const v of this.voices)if(v.b)v.fade=1
  this.voices.push({s:this.bank[id],i:0,g,pan,b:id[0]==='b',fx:'pcw'.includes(id[0]),fade:0})
 }
 tick(){
  const s=this.step++,bar=s>>4,b=bar%64,j=s%16,r=b%8,cycle=bar>>6
  const part=['Pulse','Drive','Call','Rise','Drop','Drop','Drift','Return'][b>>3]
  const rise=part==='Rise',thin=part==='Drift',full=part==='Drop'||b>=56
  const auto=rise?(r+j/16)/8:0
  if(this.fx.build&&this.n-this.start>=this.sr*480/this.bpm)delete this.fx.build
  this.auto=auto
  const drop=s===this.drop||b===32&&!j
  if(this.fx.loop){
   const len=[8,4,2,1][Math.floor(this.fx.loop*3.99)]
   if(this.loop?.len!==len)this.loop={len,start:s,base:Math.floor((s-1)/Math.max(4,len))*Math.max(4,len)}
  }else this.loop=null
  const l=this.loop,u=l?(l.base+(s-l.start)%l.len)%16:j
  const gap=rise&&r===7&&j>=14&&!drop&&!l
  const kick=drop||(!gap&&u%4===0&&(l||(!thin||u%8===0)&&(!rise||r<6))&&!this.fx.build)
  const clap=!gap&&u%8===4
  if(kick){this.hit('kick',l&&l.len<3?.62:1);this.duck=1}
  if(clap)this.hit('clap',.95)
  if(!gap){
   if(u%4===2)this.hit(b>=8&&!thin?'open':'hat',.72,.25)
   if([1,7,11,15].includes(u))this.hit('hat',u===7?.65:.34,-.32)
   if([3,10,13].includes(u))this.hit('wood',u===10?.35:.68,.35)
   if((auto>.48||this.fx.build)&&j%(auto>.8||this.mix.build>.6?1:2)===0)this.hit('clap',.18+.36*this.mix.build)
   if(drop)this.hit('air',1.25)
   const root=[30,30,38,33,30,30,35,37][r],variant=(cycle+(bar>>2))%2
   const bass=[0,0,0,7,0,0,12,0,0,0,0,0,0,7,0,12]
   if(drop||((b<8||thin?[2,7,11]:variant?[2,5,7,10,13,15]:[2,3,6,9,11,14]).includes(j)&&auto<.72)){
    let m=root+(drop?0:bass[j]);if(m>47)m-=12
    this.hit('b'+m,drop?1:(1-auto)*(.97-.48*this.mix.build)*(thin?.65:1))
   }
   if(b>=8&&[1,10,r%2?7:14].includes(j)){
    const chord=[[57,61,64,68],[57,61,64,68],[54,57,61,64],[56,59,61,64],[57,61,64,68],[57,61,64,68],[54,57,59,62],[56,59,64,66]][r]
    chord.forEach((m,i)=>this.hit('c'+m,j===1?.96:.61,(i-1.5)*.24))
   }
   if(b>=16&&(!thin||r%2)&&(!rise||r<7)){
    const phrase=r%2?{2:76,5:73,8:71,14:variant?68:69}:{0:66,3:73,6:variant?76:78,11:73,13:69}
    if(phrase[j])this.hit('p'+phrase[j],j===13?.58:.93,r%2?.18:-.14)
    if(full&&r%4===3&&j===11)this.hit('p'+80,.62,-.3)
   }
  }
  this.emit({timestamp:this.n/this.sr,bpm:this.bpm,bar:b+1,cycle:cycle+1,beat:1+(j>>2),sixteenth:j,section:part,kick,clap,build:Math.max(auto,this.mix.build),drop,cooldown:Math.max(0,(this.cool-s)*15/this.bpm),loop:l?.len||0,low:this.low,mid:this.mid||0,high:this.high})
  this.next+=this.sr*15/this.bpm*(j%2?.93:1.07)*(1-this.jog)
  this.jog*=.70
 }
 render(L,R){
  const k=1/(.016*this.sr),m=this.mix
  for(let i=0;i<L.length;i++,this.n++){
   if(this.n>=this.next)this.tick()
   if(!(this.n%32)){
    const a=32*k
    m.width+=a*.26*((this.fx.width??.5)-m.width)
    m.build+=a*((this.fx.build?Math.min(1,.24+(this.n-this.start)/this.sr*.42):0)-m.build)
    m.filter+=a*((this.fx.filter||0)-m.filter)
    m.echo+=a*((this.fx.echo||0)-m.echo)
    m.space+=a*((this.fx.space||0)-m.space)
    this.cut=1-exp(-tau*15500*exp(-4.65*m.filter-2.7*m.build)/this.sr)
   }
   this.duck*=.9992
   let dry=0,send=0,side=0
   for(let q=this.voices.length-1;q>=0;q--){
    const v=this.voices[q]
    let y=v.s[v.i++]*v.g*(v.b?1-.91*this.duck:1)
    if(v.fade){y*=v.fade;v.fade-=.006}
    if(v.i===v.s.length||v.fade<0)this.voices.splice(q,1)
    dry+=y;side+=y*v.pan;if(v.fx)send+=y
   }
   let wet=0
   for(let q=0;q<5;q++){
    const d=this.lines[q],z=d.a[d.i]
    d.h+=.024*(z-d.h)
    const hp=z-d.h
    d.a[d.i]=(q?(.095+.62*m.space+.15*m.build):(.14+.72*m.echo))*(send+dry*(q?.81*m.space:.72*m.echo))+hp*(q?.7:.32+.32*m.echo)
    if(++d.i>=(q?d.a.length:Math.round(this.sr*45/this.bpm)))d.i=0
    wet+=hp*(q?.31+.12*m.space:.72+.25*m.echo);side+=hp*(q%2?.18:-.18)
   }
   this.lp+=this.cut*(dry+wet-this.lp)
   this.vol+=k*(this.volume-this.vol)
   let x=this.lp,p=side*(1-m.filter)*(.08+1.38*m.width)
   const disc=this.disc,N=disc.length
   disc[this.n%N]=x
   const touching=this.n<this.touchUntil
   this.blend+=k*(touching?2:1)*((touching?1:0)-this.blend)
   if(this.blend>.0001){
    this.rate+=k*1.6*(this.targetRate-this.rate)
    this.head=Math.max(0,this.n-N+3,Math.min(this.n-2,this.head+this.rate))
    const j=Math.floor(this.head),f=this.head-j
    const cut=(disc[j%N]*(1-f)+disc[(j+1)%N]*f)*Math.min(1,Math.abs(this.rate)*5)
    x+=(cut*1.23-x)*this.blend*.94;p*=1-this.blend
   }
   L[i]=.94*this.vol*Math.tanh(x-p);R[i]=.94*this.vol*Math.tanh(x+p)
   this.band=(this.band||0)+.46*(x-(this.band||0))
   this.tail+=.021*(x-this.tail)
   this.high+=.002*(Math.abs(x-this.band)-this.high)
   this.low+=.002*(Math.abs(this.tail)-this.low)
   this.mid=(this.mid||0)+.002*(Math.abs(this.band-this.tail)-(this.mid||0))
  }
 }
}


