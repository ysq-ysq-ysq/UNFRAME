import {combined} from './gestures.mjs'
import {samples} from './music.mjs'
const $=id=>document.getElementById(id),pads=[...document.querySelectorAll('[data-a]')]
const rail=Array.from({length:64},()=>$('rail').appendChild(document.createElement('i')))
let ctx,node,busy=false,event,active=new Map(),until=0
function send(action,intensity=1,phase='update',source='panel'){
 const detail={action,intensity,phase,source,timestamp:ctx?.currentTime||0}
 node?.port.postMessage(detail)
 window.dispatchEvent(new CustomEvent('unframe:action',{detail}))
}
function reset(){active.clear();pads.forEach(b=>b.classList.remove('on'));send('reset');until=0;$('state').value=ctx?.state==='running'?'Auto':'Press Play to begin'}
function input({action,source,phase,intensity=1}){
 if(ctx?.state!=='running'||!node)return
 if(['kick','snare','clap','hat','wood','air','scratch','jog'].includes(action)){
  send(action,intensity,phase,source);$('state').value=action.toUpperCase();until=ctx.currentTime+.4;return
 }
 const b=pads.find(b=>b.dataset.a===action)
 if(!b)return
 if(action==='build'&&phase==='start'&&event?.cooldown>0){$('state').value='Build ready in '+Math.ceil(event.cooldown)+' s';until=ctx.currentTime+event.cooldown;return}
 if(action==='loop'&&!event){$('state').value='Wait for first beat';return}
 const key=source+'/'+action
 const old=active.get(key)
 if(phase==='start')active.set(key,{action,intensity,start:ctx.currentTime})
 else if(!old)return
 else if(phase==='update')old.intensity=intensity
 else active.delete(key)
 const group=[...active.values()].filter(v=>v.action===action)
 b.classList.toggle('on',!!group.length)
 if(group.length){
  send(action,combined(group),group.length===1&&phase==='start'?'start':'update',source)
  $('state').value=action.toUpperCase()
 }else{
  send(action,0,phase,source)
  $('state').value=phase==='cancel'?'Cancelled':action==='build'&&ctx.currentTime-old.start>=.3?'Next beat':'Auto'
 }
}
window.UNFRAME={input,width:intensity=>node?.port.postMessage({action:'width',intensity}),clock:()=>ctx?.currentTime||0}
async function transport(replay){
 if(busy)return
 busy=true
 try{
  if(!ctx){
   ctx=new AudioContext()
   await ctx.resume()
   await ctx.audioWorklet.addModule('./processor.mjs')
   node=new AudioWorkletNode(ctx,'deck',{numberOfInputs:0,outputChannelCount:[2],processorOptions:{bank:samples(ctx.sampleRate)}})
   node.port.onmessage=({data:e})=>{
    event=e
    window.dispatchEvent(new CustomEvent('unframe:beat',{detail:e}))
    $('part').textContent=e.section
    $('time').innerHTML='BAR '+String(e.bar).padStart(2,'0')+' / 64<br>BEAT '+e.beat+' / 4'
    rail.forEach((v,i)=>v.className=i===e.bar-1?'now':i<e.bar?'done':'')
    if(e.cooldown>0)pads[4].querySelector('span').textContent=''+Math.ceil(e.cooldown)+' s';else pads[4].querySelector('span').textContent='T ↓'
    if(!e.loop&&$('state').value.startsWith('Loop ·'))$('state').value='Auto'
    if(e.loop)$('state').value='Loop · '+e.loop+'/16'
    if(e.drop){$('state').value='DROP';until=ctx.currentTime+.6}
    if(until&&ctx.currentTime>=until){until=0;$('state').value='Auto'}
    for(const [key,v] of active)if(v.action==='build'&&ctx.currentTime-v.start>=480/e.bpm)input({action:'build',source:key.split('/')[0],phase:'cancel'})
   }
   $('tempo').oninput();$('vol').oninput();node.connect(ctx.destination)
  }else if(replay){reset();event=null;send('restart');await ctx.resume()}
  else if(ctx.state==='running'){reset();await ctx.suspend()}
  else await ctx.resume()
  window.dispatchEvent(new CustomEvent('unframe:transport',{detail:ctx.state==='running'}))
  $('play').textContent=ctx.state==='running'?'Ⅱ Pause':'▶ Play'
  $('state').value=ctx.state==='running'?'Auto':'Paused'
 }catch(e){$('state').value=e.message;await ctx?.close();ctx=node=null}
 finally{busy=false}
}
$('play').onclick=()=>transport(false);$('again').onclick=()=>transport(true)
let trim=1
$('vol').oninput=()=>send('volume',trim*$('vol').value/100)
addEventListener('live-control',e=>{trim=e.detail?.gain??1;$('vol').oninput()})
$('tempo').oninput=()=>{ $('rate').value=$('tempo').value;send('tempo',($('tempo').value-126)/6)}
$('reset').onclick=reset
for(const b of pads){
 const action=b.dataset.a
 const points=new Map()
 function pointer(e,phase){
  const source='pointer'+e.pointerId
  if(phase==='start'){b.setPointerCapture(e.pointerId);points.set(source,e)}
  const first=points.get(source)
  if(!first)return
  const dy=e.clientY-first.clientY,dx=e.clientX-first.clientX
  if(action==='build'&&dy>45&&e.timeStamp-first.timeStamp>350)phase='cancel'
  const value=action==='filter'?.76+dy/130:action==='loop'?.42+dx/180:1
  input({action,phase,source,intensity:Math.max(.01,Math.min(1,value))})
  if(['release','cancel'].includes(phase))points.delete(source)
 }
 b.onpointerdown=e=>pointer(e,'start');b.onpointermove=e=>pointer(e,'update')
 b.onpointerup=e=>pointer(e,'release');b.onlostpointercapture=e=>pointer(e,'cancel')
 b.oncontextmenu=e=>e.preventDefault()
}
function key(e){
 if(e.key==='Escape')return reset()
 const b=pads['qwert'.indexOf(e.key.toLowerCase())]||([' ','Enter'].includes(e.key)&&pads.includes(e.target)?e.target:null)
 if(!b)return
 e.preventDefault()
 if(!e.repeat)input({action:b.dataset.a,source:'key'+e.code,phase:e.type==='keydown'?'start':'release',intensity:b===pads[1]?.55:1})
}
window.onkeydown=window.onkeyup=key
window.onblur=()=>{if(active.size)reset()}



