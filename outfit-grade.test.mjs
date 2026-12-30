import {createRequire} from 'node:module'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {tapDock} from './test-nav.mjs'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const bundle=await build({
 stdin:{contents:`
 export {initial,give,heroes} from './src/meta'
 export {costumes,wardrobe} from './src/presentation/wardrobe'
 export {pilotReady,portraitPose,paintPilot} from './src/presentation/runner'
 export {outfitRank} from './src/domain/gearCatalog'
 export {encounter,refreshEquipment} from './src/domain/encounter'
 export {fieldMotion} from './src/presentation/fieldMotion'
 export {laneMotion} from './src/presentation/laneMotion'
 export {Game} from './src/game'
 `,resolveDir:process.cwd()},
 external:['./render'],banner:{js:'var require=()=>({})'},bundle:true,write:false,format:'iife',globalName:'actors',loader:{'.webp':'dataurl','.css':'empty'}
})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.setDefaultTimeout(10000)
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const stats=await page.evaluate(async()=>{
  const {initial,give,heroes,costumes,wardrobe,outfitRank,pilotReady,portraitPose,paintPilot,encounter,refreshEquipment,fieldMotion,laneMotion,Game}=actors
  await pilotReady
  const check=(ok,label)=>{if(!ok)throw new Error(label)}
  const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d',{willReadFrequently:true})}
  const gear=canvas(324,384),actor=canvas(300,200)
  // Capture a margin wider than one pixel. Colorless WebP guard pixels and
  // translucent sparkles are ignored. An actual clipped limb must fail.
  function bounds(ctx){
   const {width:w,height:h}=ctx.canvas
   const rgba=ctx.getImageData(0,0,w,h).data
   let l=w,r=-1,t=h,b=-1
   for(let i=3;i<rgba.length;i+=4){
    if(rgba[i]<64)continue
    const px=i>>2,x=px%w,y=Math.floor(px/w)
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
   }
   check(l>=2&&t>=2&&r<w-2&&b<h-2&&r>l&&b>t,'Image clipped or empty '+[w,h,l,r,t,b])
   return {top:t,bottom:b}
  }
  const motionFrames={lane:0,field:0}
  const portrait=(h,o)=>{
   gear.clearRect(0,0,324,384)
   portraitPose(gear,h,o)
   return gear.canvas.toDataURL()
  }
  for(const h of [0,1,2]){
   const s=initial()
   s.run.pilot=h
   const base=portrait(h,wardrobe(s,h))
   check(outfitRank(s)===0,'empty load')
   const a=give(s,0,8),b=give(s,6,0),unused=give(s,12,0)
   s.load[0]=a.uid
   check(outfitRank(s)===8,'unused gear or empty slot contributed')
   s.load[1]=b.uid
   check(base===portrait(h,wardrobe(s,h)),'C and unequipped differ')
   const f=encounter(s)
   const stills=new Set(),lanes=new Set(),fields=new Set(),tops=[],bottoms=[]
   for(let r=0;r<9;r++){
    b.rank=r;b.lv=4
    const look=wardrobe(s,h)
    check(look===costumes[h][r],'minimum rank')
    stills.add(portrait(h,look))
    const {top,bottom}=bounds(gear);tops.push(top);bottoms.push(bottom)
    refreshEquipment(s)
    check(f===encounter(s)&&f.g.circuit.outfitRank===r,'stale lobby appearance')
    const g=new Game(s.up,()=>{},h,0,s)
    check(g.circuit.outfitRank===r,'manual battle appearance')
    const paint=(model,motion,context)=>{
     paintPilot(actor,model,motion)
     bounds(actor)
     motionFrames[context]++
    }
    paint(f.g,laneMotion(f,0,true),'lane');lanes.add(actor.canvas.toDataURL())
    paint(g,fieldMotion(g,true),'field');fields.add(actor.canvas.toDataURL())
    const battle=Object.assign(initial(),{load:s.load.slice(),bag:s.bag.slice(),next:s.next})
    battle.run.pilot=h
    const lane=encounter(battle)
    for(let frame=0;frame<150;frame++){
     lane.tick(1/60)
     if(frame%5===0)paint(lane.g,laneMotion(lane,frame*3,false),'lane')
    }
    for(const angle of [0,-Math.PI/2,Math.PI/2,Math.PI]){
     for(const age of [-.12,-.05,0,.06,.18,.27,.35,.6]){
      g.t=1;g.distance=52;g.moveX=1;g.strideWeight=age===.6?1:0
      g.signature.angle=g.signature.nextAngle=angle
      g.signature.last=age<0?-4:g.t-age
      g.signature.burstAt=g.signature.last
      g.signature.aiming=age<0?g.t:-10;g.cd[h]=age<0?-age:0
      paint(g,fieldMotion(g,false),'field')
     }
    }
   }
   const spread=a=>Math.max(...a)-Math.min(...a)
   check(spread(tops)<=25&&spread(bottoms)<=5,'stage alignment '+[h,tops,bottoms])
   check(stills.size===9&&lanes.size===9&&fields.size===9,'non-distinct tiers')
   s.load[1]=0;refreshEquipment(s)
   check(f.g.circuit.outfitRank===8,'removed lowest gear')
   s.load[0]=0;refreshEquipment(s)
   check(f.g.circuit.outfitRank===0,'unequipped')
   s.load[1]=unused.uid;check(outfitRank(s)===0,'wrong slot')
  }
  return motionFrames
 })
 console.log('27 outfits and mixed-grade loadouts passed',stats)
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(9500)
 const l=sel=>p.locator(sel)
 const equip=async()=>{await tapDock(p,1);await l('.pilot-zone img').waitFor()}
 const expectRank=async r=>l('.pilot-zone[data-outfit="'+r+'"]').waitFor()
 const look=()=>l('.pilot-zone img').getAttribute('src')
 await p.goto(url)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).tap()
 await l('.launch').waitFor()
 await p.evaluate(()=>{
  const bag=[0,6,12,18,24,30,36,42,1].map((id,k)=>({id,uid:k+1,rank:k===0?3:k===8?4:8,lv:0,lock:false,fresh:false}))
  localStorage.ag1=JSON.stringify({bag,load:[1,2,3,4,5,6,7,8],next:10,lesson:'done',seconds:360,run:{best:300},characters:['키온','틴트','리프']})
 })
 await p.reload()
 await l('.runner[data-outfit="3"]').waitFor()
 await equip()
 await expectRank(3)
 const old=await look()
 await l('.gear-grid button').filter({has:l('.gear-pic[data-rank="4"]')}).first().tap()
 assert.match(await l('.piece-status').innerText(),/SSR.*LR/)
 await l('.piece-equip').tap()
 await expectRank(4)
 assert.notEqual(old,await look())
 await l('.lobby-back').tap()
 await l('.runner[data-outfit="4"]').waitFor()
 assert.equal(await l('.face .crew-frame').evaluate(el=>getComputedStyle(el,'::before').backgroundPositionX),'50%')
 await p.reload()
 await l('.runner[data-outfit="4"]').waitFor()
 await equip()
 const newLook=await look()
 await l('.gear-bar').tap()
 assert.match(await l('.spec-scroll').innerText(),/대원 의상.*\s+LR/)
 await l('.gear-specs [data-close]').tap()
 await l('[data-wear="0"]').tap()
 await l('.piece-equip').tap()
 await expectRank(8)
 assert.notEqual(newLook,await look())
 const pilots=new Set()
 for(const [h,size] of [[0,[320,568]],[1,[320,480]],[1,[390,844]],[2,[430,932]]]){
  await p.setViewportSize({width:size[0],height:size[1]})
  await l('.gear-hero').tap()
  await l('.crew-room .catalog button').nth(h).tap()
  if(await l('.crew-select').isEnabled())await l('.crew-select').tap()
  await l('.crew-room [data-close]').tap()
  await expectRank(8)
  await l('.pilot-zone img').evaluate(el=>el.decode())
  await p.evaluate(()=>document.fonts.ready)
  const bad=await l('.pilot-zone').evaluate(z=>{
   const a=z.getBoundingClientRect()
   return [...z.children].some(el=>{
    const r=el.getBoundingClientRect()
    return r.width<1||r.height<1||r.left<a.left-1||r.right>a.right+1||r.top<a.top-1||r.bottom>a.bottom+1
   })
  })
  assert(!bad,'costume or style label clipped at '+size)
  pilots.add(await look())
 }
 assert.equal(pilots.size,3)
 assert.deepEqual(errors,[])
 console.log('Swap, live lobby, reload, unequip, three pilots and phone sizes passed')
}finally{await browser.close()}
