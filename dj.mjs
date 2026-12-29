const clamp=x=>Math.max(0,Math.min(1,x))
export function perform(h,p,t,engine){
 const prev=h.prevDJ
 h.prevDJ={x:p.x,y:p.y,roll:p.roll,t,open:p.open}
 const dt=prev?t-prev.t:0
 const fire=(action,v)=>engine.send({action,intensity:v,phase:'start',source:'hand'+h.id})
 if(h.frame&&(!p.corner||p.fist)){engine.stop(h);h.frame=h.frameOn=false}
 if(h.action==='build'||t<h.block||p.fist){h.tap=null;h.scratch=0;return false}
 if(p.corner){
  if(!h.frame){engine.stop(h);h.frame=true;h.action='filter';h.pending=null}
  h.value=Math.max(.02,clamp(.14+.59*p.y+.24*h.turn))
  engine.act(h,h.frameOn?'update':'start',h.value);h.frameOn=true
  h.tap=null;h.scratch=0;return true
 }
 if(p.open&&prev?.open&&dt>0&&dt<280){
  const dx=p.x-prev.x,dy=p.y-prev.y,v=dx*1000/dt
  if(Math.abs(v)>.64&&Math.abs(dx)>.023&&Math.abs(dx)>Math.abs(dy)*1.5)h.scratch=t+440
  if(t<h.scratch){
   if(h.action)engine.stop(h)
   h.pending=h.tap=null
   h.rate=Math.abs(v)<.095?0:Math.max(-3,Math.min(3,2.1*v))
   fire('scratch',h.rate);return true
  }
 }else h.scratch=0
 return false
}
