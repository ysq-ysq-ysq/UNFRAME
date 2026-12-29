const mix=(a,b,t)=>a+(b-a)*t
const tones=[
 ['Black red','#ff1231','#ff9991','#a70817',[94,0,9],[255,8,31],[255,136,116]],
 ['Black pink','#ff299c','#ffc8ed','#ab195e',[82,1,39],[255,34,144],[255,181,228]],
 ['Klein blue','#163cff','#bdd5ff','#123ff5',[0,12,105],[0,47,218],[105,174,255]]
]

const choices=tones.map(([name,main,light,city,deep,base,peak])=>{
 const lut=new Uint8ClampedArray(766*3)
 for(let n=0;n<766;n++){
  const t=n<108?n/108:n<460?(n-108)/352:((n-460)/305)**2.4
  for(let i=0;i<3;i++)lut[n*3+i]=n<108?deep[i]*t:n<460?mix(deep[i],base[i],t):mix(base[i],peak[i],t)
 }
 const rgb=new Uint8ClampedArray(766*4)
 for(let n=0;n<766;n++){
  rgb.set(lut.subarray(3*n,3*n+3),4*n);rgb[n*4+3]=255
 }
 return {name,main,light,city,rgb,lut:new Uint32Array(rgb.buffer)}
})
// Sixteen four-bar phrases in the current 64-bar score.
const score=[2,1,0,1,2,1,2,1,0,0,1,0,2,2,1,2]
function tint(a,b,t){
 let out='#'
 for(let i=1;i<7;i+=2){
  const n=mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),t)
  out+=Math.round(n).toString(16).padStart(2,'0')
 }
 return out
}
export class Colours{
 constructor(){
  this.value=this.goal=choices[score[0]]
  this.start=0;this.last=0;this.moving=false
 }
 update(beat,time,burst,slow){
  const bpm=beat.bpm||128
  const drop=time>=burst&&time-burst<480/bpm
  const dest=choices[drop?0:score[((beat.bar||1)-1)>>2]]
  if(time<this.last){
   this.value=this.goal=dest;this.moving=false;this.last=time;return true
  }
  this.last=time
  if(dest!==this.goal){
   this.from=this.value;this.goal=dest;this.start=time
   this.duration=(drop?(slow?1:.42):(slow?4:2))*60/bpm
   const rgb=new Uint8ClampedArray(dest.rgb.length)
   this.value={name:dest.name,rgb,lut:new Uint32Array(rgb.buffer)}
   this.moving=true
  }
  if(!this.moving)return false
  const f=Math.min(1,(time-this.start)/this.duration)
  if(f===1){this.value=dest;this.moving=false;return true}
  const t=f*f*(3-2*f),out=this.value
  for(let i=0;i<out.rgb.length;i++)out.rgb[i]=mix(this.from.rgb[i],dest.rgb[i],t)
  for(const key of ['main','city','light'])out[key]=tint(this.from[key],dest[key],t)
  return true
 }
}
