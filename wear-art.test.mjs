import {createRequire} from 'node:module'
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const code=await build({entryPoints:['src/presentation/wardrobe.ts'],bundle:true,write:false,format:'iife',globalName:'closet'})
const gear=JSON.parse(fs.readFileSync('src/data/gear.json'))
const slots=JSON.parse(fs.readFileSync('src/data/slots.json'))
const destination=process.env.OUTFITS
const b=await chromium.launch({channel:'chrome'})
const manifest={scale:4,columns:['일반','고급','희귀','영웅','전설','신화','초월','불멸','영원'],sheets:[]}
try{
 const p=await b.newPage()
 await p.addScriptTag({content:code.outputFiles[0].text})
 if(destination)fs.mkdirSync(destination,{recursive:true})
 let total=0
 const errors=[]
 for(let slot=0;slot<slots.length;slot++)for(let pilot=0;pilot<(slot?1:3);pilot++){
  const rows=gear.filter(g=>g.slot===slot).sort((a,b)=>a.set-b.set||a.id-b.id)
  const report=await p.evaluate(({rows,pilot,emit})=>{
   const frames=new Set(),duplicates=[],edges=[],blank=[]
   const canvas=document.createElement('canvas')
   const {bounds}=window.closet.wearImage(rows[0].id,0,pilot)
   const w=bounds[2]*4,h=bounds[3]*4
   canvas.width=w*9;canvas.height=h*rows.length
   const ctx=canvas.getContext('2d')
   rows.forEach(({id},j)=>{
    for(let rank=0;rank<9;rank++){
     const {surface}=window.closet.wearImage(id,rank,pilot)
     const image=surface.toDataURL()
     if(frames.has(image))duplicates.push([id,rank])
     frames.add(image)
     const pixels=surface.getContext('2d').getImageData(0,0,w,h).data
     const sides=[0,0,0,0]
     let drawn=0
     for(let i=3;i<pixels.length;i+=4){
      if(pixels[i]<96)continue
      drawn++
      const n=(i-3)/4,x=n%w,y=Math.floor(n/w)
      if(!x)sides[0]++
      if(!y)sides[1]++
      if(x===w-1)sides[2]++
      if(y===h-1)sides[3]++
     }
     if(!drawn)blank.push([id,rank])
     if(sides.some(Boolean))edges.push([id,rank,...sides])
     if(emit)ctx.drawImage(surface,rank*w,j*h)
    }
   })
   return {bounds,w,h,duplicates,blank,edges,png:emit?canvas.toDataURL():''}
  },{rows,pilot,emit:!!destination})
  const file='slot-'+slot+(slot?'':'-'+['keyon','tint','riff'][pilot])+'.png'
  const {bounds,w,h,edges,blank,duplicates,png}=report
  if(destination){
   fs.writeFileSync(join(destination,file),Buffer.from(png.split(',')[1],'base64'))
   manifest.sheets.push({file,slot:slots[slot],pilot:slot?'공용':['키온','틴트','리프'][pilot],cell:[w,h],pivot:[-4*bounds[0],-4*bounds[1]],rows:rows.map(({id,name})=>({id,name}))})
  }
  if(edges.length||blank.length||duplicates.length)errors.push([file,edges.length,edges.slice(0,2),blank,duplicates.length,duplicates.slice(0,4)])
  total+=rows.length*9
 }
 if(destination)fs.writeFileSync(join(destination,'manifest.json'),JSON.stringify(manifest,null,1))
 console.log('Wardrobe checks',total,JSON.stringify(errors))
 assert.deepEqual(errors,[])
}finally{await b.close()}
