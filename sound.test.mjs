// Asset integrity, effect slice boundaries, persisted preferences and story links.
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const local=createRequire(import.meta.url)
const {build}=createRequire(local.resolve('vite'))('esbuild')
const songs=local('./src/data/score.json'),{files,cues}=local('./src/data/soundCues.json')
const names=[...Object.values(songs).map(t=>t.file),...Object.values(files)]
assert.equal(Object.keys(songs).length,6)
assert.equal(Object.keys(cues).length,40)
assert.deepEqual(readdirSync('public/audio').sort(),names.toSorted())
const clips={}
for(const file of names){
 const data=clips[file]=readFileSync('public/audio/'+file)
 assert(file.includes('-'+createHash('sha256').update(data).digest('hex').slice(0,9)+'.'))
}
for(const [bank,file] of Object.entries(files)){
 const data=clips[file]
 assert.equal(data.toString('ascii',0,4),'RIFF')
 assert.equal(data.readUInt16LE(20),1)
 assert.equal(data.readUInt16LE(22),1)
 assert.equal(data.readUInt16LE(34),16)
 const hz=data.readUInt32LE(24)
 const slices=Object.entries(cues).filter(([,v])=>v[0]===bank).sort((a,b)=>a[1][1]-b[1][1])
 let previous=-1
 for(const [cue,[,start,length]] of slices){
  assert(start>=previous+.02&&length>.1,'overlap '+cue)
  previous=start+length
  const first=Math.round(start*hz),n=Math.round(length*hz)
  assert(44+2*(first+n)<=data.length,cue)
  let energy=0,peak=0
  for(let j=0;j<n;j++){
   const amp=data.readInt16LE(44+2*(first+j))/32768
   energy+=amp*amp;peak=Math.max(peak,Math.abs(amp))
  }
  assert(energy/n>.0001&&peak<.999,'empty or clipped '+cue)
 }
}
for(const {file,length,start,gain} of Object.values(songs)){
 assert(length>40&&start>0&&gain>0&&gain<=1)
 assert(clips[file].length>=length*15000)
}
assert(clips[files.touch].length+clips[songs.marquee.file].length<2e6)
const scenarios=local('./src/data/motionComic.json').concat(local('./src/data/aftershow.json'))
for(const text of scenarios.flatMap(episode=>episode.flatMap(scene=>scene.talk))){
 assert(!text.cue||cues[text.cue])
 assert(!text.music||['whisper','encore','rest'].includes(text.music))
}
const {outputFiles:[bundle]}=await build({entryPoints:['src/presentation/soundSettings.ts'],write:false,bundle:true,format:'cjs'})
function load(initial,broken=false){
 let value=initial
 const storage={getItem(k){assert.equal(k,'nr-audio');return value},setItem(k,v){
  if(broken)throw Error('read only')
  assert.equal(k,'nr-audio');value=v
 }}
 const module={exports:{}}
 new Function('module','localStorage',bundle.text)(module,storage)
 return {...module.exports,save:()=>value}
}
const old=load('{"music":false,"fx":true}')
assert.equal(old.percentage('music'),0);assert.equal(old.percentage('fx'),70)
let updates=0
const off=old.onMix(()=>updates++)
old.setLevel('music',37);old.setLevel('fx',0);old.chooseHome('zero')
off();old.setSound('all')
assert.equal(updates,3)
assert(old.silent())
const restored=load(old.save())
assert(restored.silent())
restored.setSound('all')
assert.equal(restored.percentage('music'),37);assert.equal(restored.percentage('fx'),70)
assert.equal(restored.volume.home,'zero')
for(const invalid of ['broken','null','{"home":"__proto__","musicLevel":-20}']){
 const audio=load(invalid,true)
 assert.equal(audio.volume.home,'marquee')
 assert.equal(audio.percentage('music'),55)
 assert.equal(audio.setSound('fx'),false)
 assert.equal(audio.percentage('fx'),0)
}
console.log('PASS · OST files, 40 non-overlapping cues, levels, dialogue links and sound settings migration')
