import {Live} from './live.mjs'
import {Hands,measure,spread} from './gestures.mjs'
const $=id=>document.getElementById(id),btn=$('cam'),msg=$('status'),video=$('raw')
video.muted=true;video.playsInline=true
let stream,worker,epoch=0,timer,watch,last=0,seen=0,playing=false,waiting=false
const hands=new Hands(e=>{if(playing)window.UNFRAME.input(e)})
hands.camera=true
const wrist=$('wrist')
try{wrist.value=localStorage.getItem('unframe-wrist')??80}catch{}
wrist.oninput=()=>{
 hands.wrist=wrist.value/100
 $('gain').value=wrist.value+'%'
 try{localStorage.setItem('unframe-wrist',wrist.value)}catch{}
}
wrist.oninput()
const slider=$('sensitivity')
try{slider.value=localStorage.getItem('unframe-sensitivity')??65}catch{}
slider.oninput=()=>{
 hands.sensitivity=slider.value/100
 $('sense').value=slider.value+'%'
 try{localStorage.setItem('unframe-sensitivity',slider.value)}catch{}
}
slider.oninput()
const monitor=$('monitor'),tips=$('tips'),pen=tips.getContext('2d')
let live=null
function wipeTips(){
 pen.clearRect(0,0,tips.width,tips.height)
 if(live)live.previous=null
}
function fit(){
 const r=video.getBoundingClientRect()
 Object.assign(monitor.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'})
}
new ResizeObserver(fit).observe(video)
addEventListener('resize',fit)
function setLive(on){
 if(!live&&!on)return
 clear();wipeTips()
 live=on?new Live():null
 document.body.classList.toggle('duo',on)
 $('live').setAttribute('aria-pressed',String(on))
 monitor.hidden=!on||!stream
 $('rot').value='Rotate';$('level').value='Vol 100%'
 dispatchEvent(new CustomEvent('live-control',{detail:live?{angle:0,open:0,gain:1}:null}))
 msg.textContent=on?'Left · Rotate / Right · Volume':'DJ gestures'
 fit()
}
$('live').onclick=()=>{
 setLive(!live)
 if(live&&!stream&&!waiting)msg.textContent='Live Duo · Enable camera to start'
}
addEventListener('keydown',e=>{
 if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='v')$('live').click()
})
function showLive(points){
 const w=video.videoWidth,h=video.videoHeight
 if(tips.width!==w||tips.height!==h){tips.width=w;tips.height=h;fit()}
 monitor.hidden=false
 const state=live.update(points,w/h)
 pen.clearRect(0,0,w,h)
 for(const hand of [state.left,state.right]){
  if(!hand)continue
  const {a,b}=hand
  pen.lineWidth=w*.007;pen.strokeStyle='#ffffff';pen.fillStyle='#fff'
  pen.shadowColor='#080819';pen.shadowBlur=6
  pen.beginPath();pen.moveTo(a.x*w,a.y*h);pen.lineTo(b.x*w,b.y*h);pen.stroke()
  for(const p of [a,b]){pen.beginPath();pen.arc(p.x*w,p.y*h,w*.016,0,Math.PI*2);pen.fill()}
 }
 $('rot').value='Rot '+Math.round(state.angle*180/Math.PI)%360+'°'
 $('level').value='Vol '+Math.round(state.gain*100)+'%'
 msg.textContent=points.length?'Live Duo · V to return':'Left · Rotate / Right · Volume'
 dispatchEvent(new CustomEvent('live-control',{detail:state}))
}

function paint(){
 $('charge').hidden=hands.build==null; $('charge').value=hands.tracks.find(h=>h.action==='build')?.value||0
 $('field').classList.toggle('charge',!!hands.build)
}
function clear(){hands.clear();window.UNFRAME.width(.5);paint()}
window.addEventListener('unframe:beat',e=>{hands.bpm=e.detail.bpm;if(e.detail.cooldown>0)hands.cool=performance.now()+e.detail.cooldown*1000
})
window.addEventListener('unframe:transport',e=>{playing=e.detail;clear();wipeTips()})
window.addEventListener('unframe:action',e=>{if(e.detail.action==='reset'){clear();setLive(false)}})
function stop(reason='Camera off · Manual controls available'){
 setLive(false);++epoch;clearTimeout(timer);clearInterval(watch);clear()
 worker?.terminate();worker=null
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null
 video.hidden=true;btn.textContent='Enable camera';msg.textContent=reason;waiting=false
}
async function start(){
 if(worker||waiting)return stop()
 if(!navigator.mediaDevices?.getUserMedia||!window.Worker||!window.createImageBitmap)return stop('Camera unavailable · Try Chrome on localhost')
 const id=++epoch
 waiting=true;btn.textContent='Cancel';msg.textContent='Allow video access · No microphone'
 try{
  const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})
  if(id!==epoch){s.getTracks().forEach(t=>t.stop());return}
  stream=s;video.srcObject=s;video.hidden=false
  s.getVideoTracks()[0].onended=()=>{if(id===epoch)stop('Camera disconnected · Retry')}
  await video.play()
  if(id!==epoch)return
  msg.textContent='Loading local hand model…'
  const w=worker=new Worker('./detect.js')
  let previous=-1
  const frame=async()=>{
   if(id!==epoch)return
   if(document.hidden||previous===video.currentTime){timer=setTimeout(frame,document.hidden?150:8);return}
   previous=video.currentTime
   try{
    const bitmap=await createImageBitmap(video)
    if(id!==epoch){bitmap.close();return}
    w.postMessage({frame:bitmap,time:performance.now()},[bitmap])
   }catch(e){if(id===epoch)stop('Video interrupted · Retry')}
  }
  w.onerror=e=>{if(id===epoch)stop('Worker error · '+e.message)}
  w.onmessage=({data})=>{
   if(id!==epoch)return
   if(data.error)return stop('Tracking unavailable · '+data.error.slice(0,120))
   last=performance.now()
   if(data.ready){btn.textContent='Camera off';frame();return}
   if(live&&playing&&!document.hidden){
    showLive(data.landmarks);msg.dataset.frames=++seen
    timer=setTimeout(frame,Math.max(0,33-last+data.time));return
   }
   const ps=data.landmarks.map(p=>measure(p,video.videoWidth/video.videoHeight))
   if(playing&&!document.hidden){hands.update(ps,last);window.UNFRAME.width(spread(ps))}else clear()
   paint();seen++
   msg.textContent=!playing?'Press Play to perform':hands.build?last-hands.build<350?'BUILD · Hold fist…':'BUILD · Open quickly!':ps.length?(ps.length===2?'Width '+Math.round(spread(ps)*100)+'%':'1 tracked')+' · '+Math.round(last-data.time)+' ms':'No hand detected · Show full hand in good light'
   msg.dataset.frames=seen
   timer=setTimeout(frame,Math.max(0,33-last+data.time))
  }
  last=performance.now()
  watch=setInterval(()=>{
   const age=performance.now()-last
   if(age>365){clear();wipeTips()}
   if(age>16000&&!document.hidden)stop('Tracking timed out · Retry')
  },100)
  w.postMessage({init:true})
 }catch(e){if(id===epoch)stop(e.name==='NotAllowedError'?'Permission denied · Manual mode · Retry':'No video · '+e.name+' · Retry')}
}
btn.onclick=()=>{if(!waiting&&!playing)$('play').click();start()}
addEventListener('pagehide',()=>stop())
document.addEventListener('visibilitychange',()=>{clear();last=performance.now()})


