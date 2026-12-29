let model
onmessage=async({data})=>{
 try{
  if(data.init){
   const {HandLandmarker,FilesetResolver}=await import('./mp/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(new URL('./mp/wasm',location.href).href)
   model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./mp/hand.task',location.href).href},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.43,minHandPresenceConfidence:.43,minTrackingConfidence:.45})
   postMessage({ready:true})
  }else{
   const {landmarks}=model.detectForVideo(data.frame,data.time)
   postMessage({landmarks,time:data.time})
  }
 }catch(e){postMessage({error:String(e)})}
 finally{data.frame?.close()}
}
