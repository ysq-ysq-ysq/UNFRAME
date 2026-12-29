const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function readHand(hand,ratio){
 const point=i=>({x:1-hand[i].x,y:hand[i].y})
 const a=point(4),b=point(8)
 const distance=(p,q)=>Math.hypot((p.x-q.x)*ratio,p.y-q.y)
 const palm=Math.max(.035,distance(point(5),point(17)),.72*distance(point(0),point(9)))
 const span=distance(a,b)/palm
 return {a,b,x:point(9).x,level:clamp((span-.24)/1.14,0,1),angle:Math.atan2((b.x-a.x)*ratio,a.y-b.y)}
}
export class Live{
 constructor(){
  this.angle=0;this.gain=1;this.open=0;this.previous=null
 }
 update(hands,ratio){
  const list=hands.map(h=>readHand(h,ratio)).sort((a,b)=>a.x-b.x)
  const left=list.find(h=>h.x<.49),right=list.find(h=>h.x>.51)
  if(left&&left.level>.055){
   if(this.previous!=null){
    const d=left.angle-this.previous
    this.angle+=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-.8,.8)*1.7
   }else if(!this.seen)this.angle=left.angle*1.7
   this.seen=true;this.previous=left.angle
  }else this.previous=null
  if(left)this.open=left.level
  if(right)this.gain=right.level
  return {left,right,angle:this.angle,open:this.open,gain:this.gain}
 }
}
