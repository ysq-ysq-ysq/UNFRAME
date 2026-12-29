import {Deck} from './music.mjs'
class Player extends AudioWorkletProcessor{
 constructor(o){
  super()
  this.deck=new Deck(sampleRate,o.processorOptions.bank,e=>this.port.postMessage({...e,audioTime:currentTime}))
  this.port.onmessage=({data})=>data.action==='restart'?this.deck.restart():this.deck.action(data)
 }
 process(_,out){this.deck.render(...out[0]);return true}
}
registerProcessor('deck',Player)
