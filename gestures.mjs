import {perform} from './dj.mjs'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=x=>Math.max(0,Math.min(1,x))
export function measure(points,ratio=1){
 const p=points.map(({x,y})=>({x:(1-x)*ratio,y}))
 const width=Math.max(.025,dist(p[5],p[17]),.72*dist(p[0],p[9]))
 const tip=(i)=>dist(p[4],p[i])/width
 const fingers=[8,12,16,20]
 const reach=fingers.map(i=>(dist(p[i],p[0])-dist(p[i-2],p[0]))/width)
 const up=reach.map(v=>v>.16)
 const fist=reach.every(v=>v<.05)&&reach.filter(v=>v<-.06).length>=3
 const vee=up[0]&&up[1]&&!up[2]&&!up[3]&&dist(p[8],p[12])>.32*width&&Math.min(tip(8),tip(12))>.48
 const open=up.every(Boolean)&&tip(8)>.48&&tip(12)>.48
 // Mirrored screen coordinates. Middle knuckle to wrist stays stable during pinching.
 const roll=Math.atan2(p[9].x-p[0].x,p[0].y-p[9].y)
 const lean=clamp(((points[0].z??0)-(points[9].z??0))*ratio/width)
 // Across-palm depth, oriented consistently for mirrored left and right hands.
 const dz=((points[5].z??0)-(points[17].z??0))*ratio
 const across=(p[5].x-p[17].x)*Math.cos(roll)+(p[5].y-p[17].y)*Math.sin(roll)
 const twist=Math.atan2(dz*Math.sign(across),Math.max(width*.55,Math.abs(across)))
 const solo=!up[2]&&!up[3]&&up[0]!==up[1]
 const corner=solo&&up[0]&&tip(8)>.72&&Math.abs((p[4].x-p[9].x)*Math.cos(roll)+(p[4].y-p[9].y)*Math.sin(roll))>.64*width
 const single=solo&&!corner&&(up[0]?tip(8):tip(12))>.38?(up[0]?'kick':'snare'):null
 return {corner,single,ix:p[8].x/ratio,iy:p[8].y,my:p[12].y,twist,roll,lean,fist,vee,open,unfolding:reach.some(v=>v>.025),x:p[9].x/ratio,y:p[9].y,fy:p[4].y,fx:p[4].x/ratio,
  index:tip(8),middle:tip(12)}
}
export function spread(points){
 return points.length===2?clamp((dist(points[0],points[1])-.16)/.59):.5
}
export function combined(group){
 const values=group.map(v=>v.intensity)
 const mean=values.reduce((a,b)=>a+b,0)/values.length
 return clamp(mean+.38*(Math.max(...values)-Math.min(...values)))
}
export class Hands{
 constructor(send){this.send=send;this.tracks=[];this.serial=0;this.cool=0;this.bpm=128;this.sensitivity=.65;this.wrist=.8}
 act(h,phase,intensity=1){this.send({action:h.action,phase,intensity,source:'hand'+h.id})}
 stop(h,phase='cancel'){if(h.action)this.act(h,phase);h.action=h.want=h.loose=null}
 clear(){this.tracks.forEach(h=>this.stop(h));this.tracks=[];this.build=null}
 finish(h,t,release){
  this.stop(h,release?'release':'cancel')
  h.block=t+1150;h.locked=true;this.build=null
  if(release)this.cool=t+480000/this.bpm
 }
 pose(h,p,t){
  if(h.action==='build'){
   const elapsed=t-this.build
   h.value=Math.min(1,.24+elapsed*.00042)
   if(elapsed>=480000/this.bpm-60){this.finish(h,t,false);return true}
   if(!p.fist||p.unfolding)h.opening??=t
   else h.opening=null
   if(p.open||(h.opening!=null&&t-h.opening>320)){
    this.finish(h,t,!!p.open&&elapsed>=350&&t-h.opening<=320)
   }
   return true
  }
  if(!p.fist)h.locked=false
  if(t<h.block)return true
  const pose=p.fist?'build':p.vee?'echo':p.open?'space':null
  if(h.action==='echo'||h.action==='space'){
   if(pose===h.action){h.exit=null;return true}
   h.exit??=t
   if(t-h.exit<65&&!p.fist&&Math.min(p.index,p.middle)>.32)return true
   this.stop(h,'release')
  }
  if(!pose){h.pending=null;return false}
  if(h.action)this.stop(h,'release')
  h.want=null
  if(pose==='build'&&(h.locked||this.build!=null||t<this.cool)){h.pending=null;return true}
  if(h.pending!==pose){h.pending=pose;h.since=t}
  if(t-h.since>=(pose==='space'?135:pose==='echo'?120:145)){
   h.action=pose;h.pending=h.exit=h.opening=null
   if(pose==='build')this.build=t
   h.value=pose==='build'?.24:1
   if(pose!=='build')h.value=clamp(.54+(.5-p.y)*.65+.53*h.turn+(p.lean||0)*.24)
   this.act(h,'start',Math.max(.015,h.value))
  }
  return true
 }
 update(points,t){
  const tracks=this.tracks
  const alive=h=>t-h.last<=190||(this.camera&&t-h.last<=365&&points.some(p=>dist(h,p)<.20))
  for(const h of tracks)if(!alive(h)){if(h.action==='build')this.finish(h,t,false);else this.stop(h)}
  this.tracks=tracks.filter(alive)
  let pairs=[]
  for(const h of this.tracks)for(const p of points){
   const d=dist({x:h.x+h.vx,y:h.y+h.vy},p)
   if(d<.34)pairs.push({h,p,d})
  }
  const used=new Set(),matched=new Set()
  const assign=(h,p)=>{
   used.add(p);matched.add(h)
   h.vx=.6*(p.x-h.x)+.4*h.vx;h.vy=.6*(p.y-h.y)+.4*h.vy
   Object.assign(h,p,{last:t})
   const roll=Math.sin(p.roll||0)
   const twist=p.twist||0
   if(!h.action&&!h.pending&&!h.want)h.zero=twist
   h.zero??=twist
   const dead=(v,d)=>Math.sign(v)*Math.max(0,Math.abs(v)-d)
   const motion=dead(roll,.022)+.78*dead(twist-h.zero,.055)
   const gain=(.94+2.55*this.wrist)*(points.length===2?1.18:1)
   const target=Math.tanh(motion*gain*1.17)
   h.turn=(h.turn??target)*.30+.70*target
   const adjust=(base)=>clamp(base+.53*h.turn)
   if(perform(h,p,t,this))return
   if(this.pose(h,p,t)){
    if(h.action==='space'||h.action==='echo'){
     const v=adjust(.54+(.5-p.y)*.65+(p.lean||0)*.24)
     h.value+=.72*(v-h.value)
     this.act(h,'update',Math.max(.015,h.value))
    }
    return
   }
   const limit=.215+.16*this.sensitivity
   if(h.action){
    const gap=p[h.action==='filter'?'index':'middle']
    if(gap>limit+.115){
     h.loose??=t
     if(gap>.65||t-h.loose>=32)this.stop(h,'release')
    }else h.loose=null
   }
   if(!h.action){
    const gap=Math.min(p.index,p.middle)
    const ambiguous=Math.abs(p.index-p.middle)<.045
    let want=gap<limit?(p.index<=p.middle?'filter':'loop'):null
    if(h.want&&gap<limit+.04&&(ambiguous||!want))want=h.want
    else if(ambiguous&&!h.want)want=null
    if(h.want!==want){h.want=want;h.since=t}
    if(want&&t-h.since>=85-55*this.sensitivity){h.action=want;h.value=null}
   }
   if(h.action){
    let v=adjust(h.action==='filter'?(p.fy-.14)/.7:(p.fx-.1)/.8)
    if(h.action==='loop'&&h.value!=null&&Math.abs(v-h.value)<.032)v=h.value
    const start=h.value==null
    h.value=start?v:h.value+(Math.abs(v-h.value)>.08?.78:.48)*(v-h.value)
    this.act(h,start?'start':'update',Math.max(.01,h.value))
   }
  }
  for(const {h,p} of pairs.sort((a,b)=>a.d-b.d))if(!matched.has(h)&&!used.has(p))assign(h,p)
  for(const p of points)if(!used.has(p)&&this.tracks.length<2){
   const h={id:++this.serial,x:p.x,y:p.y,vx:0,vy:0}
   this.tracks.push(h);assign(h,p)
  }
  for(const h of this.tracks)if(!matched.has(h)&&h.action==="build")this.finish(h,t,false)
 }
}




