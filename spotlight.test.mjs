// Cross-system checks for the concert album and real, committed prize effects.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['meta','game','domain/encounter','domain/crewAccess','domain/spotlight','domain/concert','domain/motionComic','domain/campaign','domain/summons','domain/relics','application/summon','application/relicDraw','infrastructure/profileCodec']
const code=await build({stdin:{contents:entries.map(p=>"export * from './src/"+p+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const ready=()=>({...m.initial(),core:50000,relicTickets:30})
const restored=s=>m.migrate(m.encode(s))
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' ≠ '+y)
const roll=(s,k,...r)=>m.summon(s,k,1,()=>{m.refreshEquipment(s);return true},()=>r.shift()).items[0]
function damage(g){
 const enemy=new m.Bot(0,0)
 Object.assign(enemy,{x:g.x+10,y:g.y,hp:10000,max:10000,readyAt:0})
 // Isolate the final damage multiplier from criticals and separate equipment temper.
 const prior=g.circuit.equipmentPower
 g.circuit.equipmentPower=0
 g.circuit.deal(enemy,100)
 g.circuit.equipmentPower=prior
 return 10000-enemy.hp
}
function modes(s,expected){
 const f=m.encounter(s),g=new m.Game(s.up,()=>{},s.run.pilot,0,s)
 for(const battle of [g,f.g]){
  close(m.totalImpact(battle.circuit.v),expected)
  close(damage(battle),100+expected)
 }
}
{
 const s=ready()
 const fight=m.encounter(s)
 modes(s,0)
 const got=m.drawRelics(s,1,()=>{m.refreshEquipment(s);return true},()=>.96)
 assert.equal(got.length,1)
 assert.equal(m.relics[got[0].id].grade,'L')
 modes(s,18)
 assert.equal(roll(s,'crew',.90).id,2);modes(s,30)
 assert.equal(roll(s,'crew',.7).id,1);modes(s,36)
 assert.equal(roll(s,'crew',.91).level,2);modes(s,36)
 const p=roll(s,'gear',.97,.21)
 assert.equal(p.level,4);modes(s,36)
 const slot=m.gear[p.id].slot
 s.load[slot]=p.uid;m.refreshEquipment(s)
 assert.equal(m.encounter(s),fight)
 modes(s,40)
 s.run.pilot=2
 modes(s,43);modes(restored(s),43)
 s.load[slot]=0;m.refreshEquipment(s);modes(s,39)
}
for(const [n,base,cap] of [[0,.5,2.3],[1,2,6.5],[2,6,19.5],[3,18,54]]){
 const {items}=m.relicBands[n]
 assert.equal(items.length,3)
 for(const {id} of items){
  assert.equal(m.relicForce(id,0),0)
  assert.equal(m.relicForce(id,1),base)
  assert.equal(m.relicForce(id,10),cap)
  const s=ready();s.vault[id].copies=1
  modes(s,base);s.vault[id].copies=55;m.refreshEquipment(s);modes(s,cap)
 }
}
{
 const s=ready()
 s.vault.forEach(x=>x.copies=m.maxCopies)
 modes(s,246.9)
 const previous=s.core
 const gifts=m.drawRelics(s,10,()=>true,()=>.96)
 assert.equal(gifts.length,10)
 assert.equal(s.core,previous+1000)
 assert.equal(s.relicTickets,20)
 modes(restored(s),246.9)
}
for(const [id,ability] of m.moveCatalog.entries()){
 const s=ready(),chance=x=>(id+x)/18
 const normal=roll(s,'skill',chance(.949999))
 assert.equal(normal.id,id);assert.equal(normal.overclock,undefined)
 const rare=roll(s,'skill',chance(.95))
 assert.deepEqual(rare,{id,previous:1,overclock:true,level:6,refund:0})
 assert.equal(m.autoBonus(s,ability.hero,ability.slot),42)
 if(id)assert.equal(m.moveMultiplier(s,ability.hero,ability.slot),1)
 const cap=roll(s,'skill',chance(.99))
 assert.equal(cap.previous,6);assert.equal(cap.level,10)
 const excess=roll(s,'skill',chance(.97))
 assert.equal(excess.refund,25);assert.equal(excess.overclock,undefined)
 assert.deepEqual(restored(s).draws,s.draws)
 const before=m.encode(s)
 assert(!m.summon(s,'skill',10,()=>false,()=>((id+1)%18+.96)/18))
 assert.equal(m.encode(s),before)
 modes(s,0)
}
assert.equal(m.chapters.length,10)
const script=createRequire(import.meta.url)('./src/data/motionComic.json')
const after=createRequire(import.meta.url)('./src/data/aftershow.json')
const cues=createRequire(import.meta.url)('./src/data/soundCues.json').cues
for(let d=0;d<5;d++){
 const s=ready()
 for(let i=0;i<10;i++){
  const base=d*300+i*30
  s.run.difficulty=d
  for(const n of [0,4,5,14,15,29,30]){
   s.run.best=base+n;s.run.cleared=i*30+n
   const issue=m.comicIssue(s,d,i)
   const radio=m.checkIn(s)
   assert.equal(!!radio.question,d===0&&n>=5&&n<30)
   if(radio.question){
    assert.notEqual(radio.question.pilot,radio.answer.pilot)
    assert([radio.question.pilot,radio.answer.pilot].includes(s.run.pilot))
   }
   const [open,middle,reveal]=script[i+1]
   assert(middle.split>0&&middle.split<middle.talk.length)
   const spoken=[...open.talk,...(n>=15?middle.talk:n>=5?middle.talk.slice(0,middle.split):[]),...(n===30?reveal.talk:[])]
   if(n===30&&d>0&&[2,5,8].includes(i))spoken.push(...after[d][[2,5,8].indexOf(i)].talk)
   const readable=spoken.length
   assert.deepEqual(issue.beats.map(b=>b.line.line),spoken.map(t=>t.line))
   assert.equal(issue.beats.length,readable)
   assert.equal(issue.frames.flatMap(c=>c.talk).length,readable)
   assert.equal(issue.frames.length,n===30?3+Number(d>0&&[2,5,8].includes(i)):n>=5?2:1)
   assert.equal(issue.nextGate,n===30?'':(i+1)+'-'+(n>=15?30:n>=5?15:5))
   assert.equal(issue.full,n===30)
   assert.equal(!!m.comicIssue(s,d,i+1),n===30)
   assert.equal(!!m.comicIssue(s,d,10),n===30&&i===9)
   if(n===30&&i===9){
    const end=m.comicIssue(s,d,10)
    assert.equal(end.frames.length,d?4:3)
    if(d)assert.deepEqual(end.frames.at(-1).talk,after[d][3].talk)
    const first=end.beats.find(b=>b.music==='encore')
    assert(first.line.line.includes('기다려 줘서'))
    assert(end.beats.some(b=>b.line.hold===7000&&b.music==='rest'))
   }
   assert.equal(m.comicIssue(s,d,-1).beats.length,27)
   const state=m.chapterState(s,d,i)
   assert(state.started);assert.equal(state.done,n===30);assert.equal(state.progress,n)
   if(i<9)assert.equal(m.chapterState(s,d,i+1).started,n===30)
   if(i===9&&d<4)assert.equal(m.chapterState(s,d+1,0).started,n===30)
   if(n===30){
    const signal=m.streetSignal(s)
    assert.equal(signal.id,i);assert.equal(signal.diff,d);assert(signal.fresh)
    s.album.read=d*10+i+1
    assert(!m.streetSignal(s).fresh)
   }
  }
 }
}
{
 const s=ready()
 assert.deepEqual(s.album,{early:0,intro:false,read:0})
 assert(m.migrate(JSON.stringify({run:{cleared:33,best:33}})).album.intro)
 assert.deepEqual(m.restoreAlbum({early:10,read:-42},false),s.album)
 for(const h of [1,2])m.recordDebut(s,h)
 const saved=restored(s)
 assert(m.chapterState(saved,0,4).early&&m.chapterState(saved,0,9).early)
}
{
 const s=ready()
 s.run.cleared=s.run.best=300
 const before=m.encode(s)
 const all=Array.from({length:12},(_,k)=>m.comicIssue(s,0,k-1))
 for(const issue of all){
  assert.equal(issue.frames.length,3)
  assert(issue.frames.every(scene=>scene.talk.length>=5&&scene.sfx&&scene.fx))
 }
 assert.equal(new Set(all.map(v=>v.title)).size,12)
 const speaker=all.flatMap(issue=>issue.beats.map(b=>b.line))
 assert.equal(speaker.length,284)
 assert(speaker.every(l=>!l.cue||Object.hasOwn(cues,l.cue)))
 assert(speaker.filter(l=>l.cue).length>=50)
 assert(speaker.every(l=>l.line&&l.who))
 assert.equal(m.encode(s),before)
 for(const k of [-2,11,NaN,.5])assert.equal(m.comicIssue(s,0,k),undefined)
 const alt=ready();alt.run.best=alt.run.cleared=300
 for(const [id,chapter] of [[1,4],[2,9]]){
  m.recordDebut(alt,id)
  const same=m.comicIssue(s,0,chapter),early=m.comicIssue(alt,0,chapter)
  assert.notDeepEqual(same.beats,early.beats)
  assert.deepEqual(m.comicIssue(s,0,chapter),all[chapter+1])
 }
}
const epilogues=after.flat().flatMap(x=>x.talk)
assert.equal(epilogues.length,48)
assert(epilogues.every(x=>!x.cue||Object.hasOwn(cues,x.cue)))
console.log('PASS · 12 issues, 36 panels, 284 lines, 350 disclosure points and alternate cast without save mutation')
console.log('PASS · 12 relics, 18 overclock boundaries, party and gear damage, both modes, 50 chapter gates, legacy saves')
