import {chromium} from 'playwright-core'
import {appendFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',console.error)
await page.goto('http://127.0.0.1:5188/?bench')
await page.waitForFunction(()=>window.benchmark)
console.log(browser.version(),await page.evaluate(()=>{let gl=document.querySelector("main>canvas").getContext("webgl2")||document.querySelector("main>canvas").getContext("webgl");return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
for(let n of (process.argv.length>2?process.argv.slice(2).map(Number):[500,100,300,1000]))for(let idle of process.env.COMBAT_ONLY?[false]:[false,true]){
let result=await page.evaluate(async({n,idle})=>{
let g=window.benchmark(n,idle);if(!idle)for(const i of [16,16,15,17,17,18,29,29,32,22,22,24,19,19,12,33,33,14,2,2,9,1,1,8])g.circuit.take(i)
let minimum=Infinity,maximum=0,frames=[],start=performance.now(),last=start,acc=0,t0=0,k=0,sim=0
return new Promise(resolve=>{function run(){
let now=performance.now(),dt=now-last;last=now;acc+=Math.min(dt,250)


if(t0){frames.push(dt);minimum=Math.min(minimum,g.enemies.length);maximum=Math.max(maximum,g.enemies.length)}
else if(now-start>5000){t0=now;k=g.kills;sim=g.t}
if(t0&&now-t0>=60000){frames.sort((a,b)=>a-b);let worst=frames.slice(-Math.ceil(frames.length*.01))
resolve({minimum,maximum,n,idle,seconds:(now-t0)/1000,sim:g.t-sim,kills:g.kills-k,frames:frames.length,fps:frames.length*1000/(now-t0),low:1000*worst.length/worst.reduce((a,b)=>a+b),p95:frames[Math.floor(frames.length*.95)]})}
else requestAnimationFrame(run)}requestAnimationFrame(run)})
},{n,idle})
console.log(result);appendFileSync('reports/performance-release.jsonl',JSON.stringify(result)+'\n')
}
}finally{await browser.close()}





