import {combatCue} from '../domain/combatCue'
import songs from '../data/score.json'
import samples from '../data/soundCues.json'
import {onMix,percentage,volume,type Track} from './soundSettings'

export type Cue=keyof typeof samples.cues
type Bank=keyof typeof samples.files
type Room='title'|'lobby'|'battle'|'boss'|'weekly'|'result'
type NowPlaying={track:Track;source:AudioBufferSourceNode;gain:GainNode;start:number;offset:number}
type Bus={context:AudioContext;music:GainNode;fx:GainNode;duck:GainNode}
type Layer={host:HTMLElement;track?:Track}
type Voice={source:AudioBufferSourceNode;gain:GainNode;important:boolean;tag:string}
const effects=new Map<Bank,AudioBuffer>(), voices=new Set<Voice>()
const loading=new Map<string,Promise<AudioBuffer>>()
const failed=new Map<string,number>(), cooldown=new Map<string,number>()
const savedTimes=new Map<Track,number>()
let bus:Bus|undefined,decoder:BaseAudioContext|undefined,player:NowPlaying|undefined
let room:Room='title',layer:Layer|undefined,request:Track|undefined
let revision=0,sceneToken=0,away=false,enabled=false,hold=false,quiet=false
let previewTitle=false,duckUntil=0,opened=false
let currentRate=()=>1
let watcher:((id:Track,error:boolean)=>void)|undefined
export function watchScore(fn:NonNullable<typeof watcher>){
 watcher=fn
 return ()=>{if(watcher===fn)watcher=undefined}
}
export function playhead(t:Track){
 if(!enabled||!bus||bus.context.state==='closed')return
 if(player?.track!==t)return null
 return (player.offset+Math.max(0,bus.context.currentTime-player.start))%songs[t].length
}
const hidden=()=>away||document.hidden
const desired=():Track|undefined=>{
 if(layer)return layer.track
 if(room==='lobby')return volume.home
 if(room==='title')return previewTitle?'encore':undefined
 if(room==='battle')return 'chase'
 if(room==='boss')return 'zero'
 if(room==='weekly')return 'relay'
 return undefined
}
function ramp(gain:GainNode,value:number,seconds=.025){
 const param=gain.gain,now=gain.context.currentTime
 if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now)
 else {const prev=param.value;param.cancelScheduledValues(now);param.setValueAtTime(prev,now)}
 param.linearRampToValueAtTime(value,now+seconds)
}
function refreshMix(){
 if(!bus)return
 const m=percentage('music')/100,f=percentage('fx')/100
 ramp(bus.music,m**1.15*(quiet&&!layer ? .36:1)*.85,.05)
 ramp(bus.fx,f**1.12*.85,.014)
 if(!volume.fx)stopVoices()
}
function duckMusic(db:number,holdSeconds:number){
 if(!bus)return
 const now=bus.context.currentTime
 if(duckUntil>now+holdSeconds)return
 duckUntil=now+holdSeconds
 const v=10**(-db/20)
 ramp(bus.duck,v,.025)
 bus.duck.gain.setValueAtTime(v,duckUntil)
 bus.duck.gain.linearRampToValueAtTime(1,duckUntil+.38)
}

async function bytes(file:string){
 // The file build injects only the compressed bytes. Do not make file: requests.
 const local=(globalThis as {__nrClips?:Record<string,string>}).__nrClips?.[file]
 if(local){
  const raw=atob(local),data=new Uint8Array(raw.length)
  for(let n=0;n<raw.length;n++)data[n]=raw.charCodeAt(n)
  return data.buffer
 }
 const control=new AbortController()
 const timer=window.setTimeout(()=>control.abort(),18000)
 try{
  const r=await fetch('/audio/'+file,{signal:control.signal})
  if(!r.ok)throw Error('Audio unavailable')
  return await r.arrayBuffer()
 }finally{window.clearTimeout(timer)}
}
// Only the playing score stays decoded. An obsolete slow download cannot
// replace a more recent scene. Retain the short effects, not six full songs.
function buffer(file:string,score?:Track){
 if(!bus||(failed.get(file)??0)>performance.now())return Promise.resolve(undefined)
 const previous=loading.get(file)
 if(previous)return previous
 const task=bytes(file).then(async data=>{
  if(score&&desired()!==score)throw 'obsolete'
  const decoded=await decoder!.decodeAudioData(data)
  if(!decoded.length)throw Error('Empty track')
  return decoded
 })
 loading.set(file,task)
 void task.catch(err=>{
  if(err!=='obsolete')failed.set(file,performance.now()+12000)
 }).finally(()=>loading.delete(file))
 return task
}
function bank(id:Bank){
 if(!bus||!volume.fx||effects.has(id))return
 const file=samples.files[id]
 if(loading.has(file))return
 void buffer(file).then(b=>{if(b)effects.set(id,b)}).catch(()=>{})
}
function fadeOut(old:NowPlaying,duration:number){
 const now=old.source.context.currentTime
 const elapsed=old.offset+Math.max(0,now-old.start)
 savedTimes.set(old.track,elapsed%songs[old.track].length)
 if(duration>0)ramp(old.gain,0,duration)
 old.source.stop(now+duration+.004)
}
function silence(duration:number){
 revision++
 request=undefined
 if(player){fadeOut(player,duration);player=undefined}
}
function score(){
 const id=desired()
 if(!bus||hidden())return
 if(!id||!volume.music||hold){
  if(request||player)silence(hold||!volume.music ? .04:.36)
  return
 }
 if(player?.track===id){
  if(request){revision++;request=undefined}
  return
 }
 if(request===id)return
 const ticket=++revision,track=songs[id]
 request=id
 const studio=bus
 void buffer(track.file,id).then(clip=>{
  if(ticket!==revision||!volume.music||desired()!==id||hold||hidden())return
  if(!clip){silence(.16);watcher?.(id,true);return}
  const ctx=studio.context,source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=clip;source.loop=true
  source.loopStart=track.start
  source.loopEnd=Math.min(clip.duration,track.start+track.length)
  const now=ctx.currentTime,offset=savedTimes.get(id)??0
  const old=player
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(track.gain,now+(old ? .52:.14))
  source.connect(gain).connect(studio.duck)
  source.onended=()=>{source.disconnect();gain.disconnect()}
  source.start(now,source.loopStart+offset)
  player={track:id,source,gain,start:now,offset}
  if(old)fadeOut(old,.44)
  watcher?.(id,false)
 }).catch(()=>{if(revision===ticket){silence(.16);watcher?.(id,true)}})
 .finally(()=>{if(revision===ticket)request=undefined})
}
function stopVoice(v:Voice){
 ramp(v.gain,0,.012);v.source.stop(v.source.context.currentTime+.016);voices.delete(v)
}
function stopVoices(){
 for(const v of voices)stopVoice(v)
}
function wake(){
 if(!enabled||hidden()||!volume.fx&&!volume.music)return
 try{
  if(!bus){
   const AudioEngine=window.AudioContext||(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext
   if(!AudioEngine)return
   const context=new AudioEngine({latencyHint:'interactive'})
   const music=context.createGain(),fx=context.createGain(),duck=context.createGain()
   const out=context.createDynamicsCompressor()
   out.threshold.value=-6;out.knee.value=5;out.ratio.value=8;out.attack.value=.003;out.release.value=.14
   duck.connect(music);music.connect(out);fx.connect(out);out.connect(context.destination)
   bus={context,music,fx,duck}
   decoder=context
   // Keep a stereo loop below 23 MiB even on a high sample rate device.
   try{decoder=new OfflineAudioContext(2,1,32000)}catch{}
   refreshMix()
  }
  if(bus.context.state!=='running')void bus.context.resume().catch(()=>{})
  bank('touch')
  if(room==='battle'||room==='boss'||room==='weekly')bank('play')
  if(layer?.host.classList.contains('album-dialog'))bank('story')
  score()
 }catch{/* A webview without audio must still play the game. */}
}
function leave(){
 if(!bus)return
 sceneToken++
 // Keep the music cursor, discard any partially heard clicks and hits.
 stopVoices();cooldown.clear()
 if(bus.context.state!=='closed')void bus.context.suspend().catch(()=>{})
}
export function soundRoom(next:Room){
 hold=false;quiet=false
 if(next!==room){
  previewTitle=false
  if(next==='result')stopVoices()
  room=next;sceneToken++
  if(next==='battle'||next==='weekly'||next==='boss'){
   const t=desired()
   if(t)savedTimes.delete(t)
   bank('play')
  }
 }
 refreshMix();score()
}
export function pauseMusic(value:boolean){
 hold=value
 if(value){stopVoices();sceneToken++}
 score()
}
export function quietMusic(value:boolean){
 if(quiet===value)return
 quiet=value;refreshMix()
}
export function listen(host:HTMLElement,track?:Track){
 // A listener may have auditioned the theme at login or inside the jukebox.
 // Its first note still belongs at the first live performance.
 if(track==='encore'&&host.classList.contains('album-dialog')&&layer?.track!==track)savedTimes.delete(track)
 if(layer?.host!==host){
  const previous=layer
  layer={host,track}
  sceneToken++
  host.addEventListener('close',()=>{
   if(layer?.host!==host)return
   layer=previous?.host.isConnected?previous:undefined
   sceneToken++;stopVoices();refreshMix();score()
  },{once:true})
 }else layer.track=track
 if(host.classList.contains('album-dialog'))bank('story')
 refreshMix();score()
}
export function titleMusic(on:boolean){
 previewTitle=on
 if(on)wake()
 score()
}
function play(id:Cue,sound:AudioBuffer,level:number,speed:number,tag:string,important:boolean){
 if(!bus||!volume.fx||hidden()||currentRate()>2)return
 const {context:ctx,fx}=bus
 if(voices.size>=9){
  const v=Array.from(voices).find(s=>!s.important)
  if(!v)return
  stopVoice(v)
 }
 const [,start,len]=samples.cues[id] as [Bank,number,number]
 // Preserve both key strokes on a heavy hit. During a combo alternate the
 // downstroke with the lighter release instead of replaying a full clatter.
 const light=tag==='street'||tag==='weapon'
 const trim=id==='key'||id==='glass' ? .055 : id==='paint' ? .085 : light&&id==='clack'&&speed>1.1 ? .21 : 0
 const duration=light&&id==='clack' ? .185 : light&&id==='chord' ? .33 : light&&id==='paint' ? .36 : len-trim
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 const v={source,gain,tag,important}
 source.buffer=sound;source.playbackRate.value=speed;gain.gain.value=level
 if(duration+trim<len){
  const end=ctx.currentTime+duration/speed
  gain.gain.setValueAtTime(level,end-(id==='clack' ? .034 : .09))
  gain.gain.linearRampToValueAtTime(0,end-.003)
 }
 source.connect(gain).connect(fx)
 source.onended=()=>{voices.delete(v);source.disconnect();gain.disconnect()}
 voices.add(v)
 source.start(0,start+trim,duration)
}
// Cooldowns use the audio clock, never a random number or a simulation tick.
export function cue(id:Cue,level=.4,interval=.075,pitch=1,group:string=id,important=false){
 if(!bus||!volume.fx||hidden()||currentRate()>2)return
 const now=bus.context.currentTime
 if((cooldown.get(group)??-Infinity)>now)return
 cooldown.set(group,now+interval)
 const sheet=samples.cues[id][0] as Bank
 const cached=effects.get(sheet)
 if(cached){play(id,cached,level,pitch,group,important);return}
 const ticket=sceneToken
 bank(sheet)
 const load=loading.get(samples.files[sheet])
 if(load)void load.then(clip=>{
  if(ticket===sceneToken&&bus&&bus.context.currentTime-now<(important?1.15:.25)&&!hidden()){
   play(id,clip,level,pitch,group,important)
  }
 }).catch(()=>{})
}
export function silenceScene(){
 sceneToken++
 for(const v of voices)if(v.tag==='comic')stopVoice(v)
}
export function storySound(id:Cue,level=.6,pitch=1){
 silenceScene()
 cue(id,level,.08,pitch,'comic',true)
}
export function gameSound(n:number){
 if(!bus||!volume.fx||hidden()||currentRate()>2)return
 if(n>=combatCue.weapon&&n<combatCue.weapon+3){weaponSound(n-combatCue.weapon,false);return}
 if(n>=combatCue.burst&&n<combatCue.burst+3){weaponSound(n-combatCue.burst,false,true);return}
 if(n>=combatCue.telegraph&&n<combatCue.telegraph+10){
  cue('warning',.56,.48,.91+(n-combatCue.telegraph)*.023,'danger',true)
  duckMusic(4,.32);return
 }
 if(n>=combatCue.strike&&n<combatCue.strike+10){
  cue('blast',.39,.32,.85+(n-combatCue.strike)/30,'strike');return
 }
 switch(n-combatCue.field){
  case 3:cue('body',.35,.35,.85,'field');return
  case 4:cue('pop',.3,.35,.83,'field');return
  case 5:cue('thud',.26,.45,1.22,'field');return
  case 12:cue('slide',.21,.45,1.26,'field');return
  case 13:cue('spark',.26,.45,1.14,'field');return
 }
 switch(n){
  case 95:cue('thud',.48,.27,.96);return
  case 170:case 175:cue('body',.37,.4,.81);return
  case 455:case 595:cue('chime',.47,.4,1.1);return
  case 460:case 690:cue('key',.53,.1,1.16);return
  case 650:cue('equip',.42,.16,1.16);return
  case 735:case 760:case 770:cue('collect',.47,.2);return
  case 820:cue('metal',.56);cue('reward',.4,.4,1.24);return
  case 950:case 990:case 1030:case 1070:case 1250:cue('legend',.58,1.1);return
  case 1140:cue('spark',.52);cue('chime',.46,.3);return
  case 1320:cue('blast',.75,.8,.79);return
 }
}
const weapons:Cue[]=['clack','paint','chord']
let accent=0
export function weaponSound(pilot:number,street:boolean,special=false){
 if(!bus||!volume.fx||hidden()||street&&(room!=='lobby'||layer))return
 const step=accent++%6
 const pitch=[1.035,1.152,.978,1.087,1.208,1.12][step]
 const level=(street ? .079 : .192)*(pilot===2 ? .85 : 1)
 const tag=street?'street':'weapon'
 if(special){
  cue(pilot===2?'pick':pilot===1?'paint':'bat',level*1.25,.75,pilot===2?1:.94,tag+'-strong')
  return
 }
 cue(weapons[pilot],level*[1,.78,.9,.73,1,.84][step],street?1.65:pilot===2 ? .62 : .27,pilot===2?1:pitch,tag)
}
export function awardSound(key:string,size:number){
 if(!bus||!volume.fx||hidden()||currentRate()>2||layer)return
 if(key==='zone'||key==='training'){cue('coin',.28,.52,1.13);return}
 if(key==='mythic'&&room==='lobby'){cue('legend',.54,1.2);return}
 if(['win','record','weekly','mythic','weapon','cut','equip'].includes(key))return
 if(key==='chapter'||key==='recruit')cue('victory',.52,2.1)
 else if(key==='boss')cue('reward',.4,.85)
 else if(size===2)cue('legend',.48,1.1)
 else if(size===1)cue('collect',.4,.42)
 else cue('glass',.3,.23)
}
export function resultSound(won:boolean,defeated=false){
 soundRoom('result')
 if(won)cue('victory',.68,1.5,1,'finish',true)
 else if(defeated)cue('loss',.55,1.5,1,'finish',true)
 else cue('collect',.49)
}
export function installSound(bench:boolean,rate:()=>number){
 if(bench||enabled)return
 enabled=true;currentRate=rate
 const unlock=(e:Event)=>{
  if(!e.isTrusted)return
  opened=true
  if(!bus||bus.context.state!=='running'||(!player&&!request&&desired()))wake()
 }
 for(const event of ['pointerdown','pointerup','touchend','keydown','click'])document.addEventListener(event,unlock,{capture:true,passive:true})
 document.addEventListener('click',e=>{
  if(!bus||e.button!==0)return
  const b=e.target instanceof Element?e.target.closest<HTMLElement>('button,summary,[role="button"]'):null
  if(!b||b.closest(':disabled,[aria-disabled="true"],[inert],aside,.pick,[data-sound],.training,.ink-main,[data-line],[data-back-line],[data-auto]'))return
  if(b.matches('.launch'))cue('slide',.49)
  else if(b.matches('.menu-return,.lobby-back,[data-exit],[data-close]'))cue('slide',.34,.09,.84)
  else if(b.matches('[data-menu],.map-open,.history-key,.ticket-tab'))cue('pop',.32,.085,1.08)
  else if(b.matches('.gear-cell,[data-equip],[data-tune],[data-pilot]'))cue('equip',.3,.16)
  else cue('key',.24,.065,1.12)
 },{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else if(opened)wake()})
 window.addEventListener('pagehide',()=>{away=true;leave()})
 window.addEventListener('pageshow',()=>{away=false;if(opened)wake()})
 onMix(()=>{if(opened)wake();refreshMix();score()})
}
