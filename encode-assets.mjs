import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage()
for(const name of ['kit','keepsakes','talents','districts','town']){
 const path='src/presentation/'+name
 const raw=readFileSync(path+'.png')
 const encoded=await page.evaluate(async png=>{
 const img=new Image()
 img.src='data:image/png;base64,'+png
 await img.decode()
 const c=document.createElement('canvas')
 c.width=img.naturalWidth;c.height=img.naturalHeight
 c.getContext('2d').drawImage(img,0,0)
 const result=c.toDataURL('image/webp',.92)
 if(!result.startsWith('data:image/webp;'))throw Error('No encoder')
 return result.split(',')[1]
 },raw.toString('base64'))
 const bytes=Buffer.from(encoded,'base64')
 writeFileSync(path+'.webp',bytes)
 console.log(name,raw.length,bytes.length)
}
}finally{await browser.close()}
