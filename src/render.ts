import {Application,Texture,Sprite} from 'pixi.js'
export const app=new Application()
await app.init({width:1280,height:720,preference:'webgl',autoStart:false,background:0x091222})
document.querySelector('main')!.prepend(app.canvas)
function texture(n:number,paint:(c:CanvasRenderingContext2D)=>void){
 const a=document.createElement('canvas');a.width=a.height=n
 paint(a.getContext('2d')!);let t=Texture.from(a);t.source.scaleMode='nearest';return t
}
const tile=texture(384,c=>{
 for(let i=0;i<16;i++){
 let x=i%4*96,y=Math.floor(i/4)*96
 c.fillStyle=['#101f30','#102134','#132437'][i%3];c.fillRect(x,y,94,94)
 c.fillStyle='#20364a';c.fillRect(x,y,94,2);c.fillRect(x+6,y+6,3,3)
 if(i%5===0)for(let j=0;j<7;j++)c.fillRect(x+24,y+25+j*6,48,3)
 }
 c.fillStyle='#224555';c.fillRect(181,0,3,384);c.fillRect(187,0,1,384)
 c.fillStyle='#38828c';c.fillRect(181,40,3,23)
 c.font='bold 36px monospace';c.fillStyle='#21384b';c.fillText('07',312,352)
})
const patterns=[
['  2   2  ',' 2222222 ','22 333 22',' 2222222 ','22 111 22',' 2     2 '],
['2       2','22 222 22','222333222','  21112  ','   222   ','   3 3   '],
['    2    ','  2222  2',' 22111222','222333222','22211122 ','2  2222  ','    2    '],
['  22222  ','221111122','221333122','222111222','221222122',' 22   22 '],
['    22   ','   2442  ','   2442  ','  222222 ','  133331 ','  111111 ','   2222  ','422444422','  2444422','  211112 ','   2  2  ','  11  11 ']]
const icons=[...['#fa586b','#ea73da','#fb9149','#be78ff','#ff5060','#ffa027','#f878ac','#ff334c','#ffe051','#ff844c','#ff325d','#40f8ff'].map((col,i)=>texture(64,c=>{
 let p=patterns[i===11?4:i%4];c.shadowColor=col;c.shadowBlur=6
 p.forEach((row,y)=>[...row].forEach((v,x)=>{if(+v){c.fillStyle=['','#101128',col,'#fffbcd','#eaffff'][+v];c.fillRect(5+x*6,32-p.length*2.5+y*5,6,5)}}))
})),texture(32,c=>{c.translate(16,16);c.rotate(Math.PI/4);c.fillStyle='#fff';c.fillRect(-9,-9,18,18);c.fillStyle='#aaa';c.fillRect(0,0,9,9)}),texture(32,c=>{c.fillStyle='#ffb632';c.fillRect(1,5,30,23);c.fillStyle='#582947';c.fillRect(3,14,26,4);c.fillStyle='#fff';c.fillRect(13,13,6,8)})]
for(const [color,rows] of [
 ['#75ffa7',['  2     2  ','  2244422  ','   21112   ','  2133312  ','   22222   ',' 242444242 ','24124442142','  2222222  ',' 221222122 ','21  2 2  12','   11 11   ']],
 ['#d09cff',['   22222   ','  2244422  ',' 221111122 ',' 221333122 ','  2111112  ','22224442222','24221112242','  2442442  ','  2211122  ','  22   22  ',' 111   111 ']]
 ] as [string,string[]][]){
 icons.push(texture(64,c=>{c.shadowColor=color;c.shadowBlur=5;rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(+v){c.fillStyle=['','#121225',color,'#fff599','#ffffff'][+v];c.fillRect(4+5*x,5+5*y,5,5)}}))}))
}
icons.push(texture(128,c=>{
 c.strokeStyle='white';c.lineWidth=3;c.beginPath();c.arc(64,64,61,0,Math.PI*2);c.stroke();c.fillStyle='#ffffff28';c.fill()
 c.setLineDash([9,8]);c.beginPath();c.arc(64,64,54,0,Math.PI*2);c.stroke()
}))
const sea=texture(384,c=>{
 c.fillStyle='#07192b';c.fillRect(0,0,384,384)
 for(let x=0;x<384;x+=96)for(let y=0;y<384;y+=96){
 c.strokeStyle='#123345';c.lineWidth=2;c.strokeRect(x+3,y+3,90,90)
 c.fillStyle='#184258';c.fillRect(x+9,y+10,16,3)
 }
 c.strokeStyle='#175364';c.lineWidth=4
 for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,220+i*9);c.lineTo(120,220+i*9);c.lineTo(200,140+i*9);c.lineTo(300,140+i*9);c.lineTo(384,220+i*9);c.stroke()}
 c.fillStyle='#378293';c.font='bold 19px monospace';c.fillText('B-12',30,166)
 for(let k=0;k<30;k++){c.fillStyle='#3ab4bb55';c.fillRect(k*71%380,k*139%380,3,3)}
})
import heroes from './data/heroes.json'
for(const h of heroes.slice(3))icons.push(texture(64,c=>{
 c.shadowColor=h.color;c.shadowBlur=4
 const masks=['   2 2 2   ','  2 222 2  ','    222    ',' 222222222 ',' 2  222  2 ']
 const p=[masks[h.id-3],'   22222   ','  2111112  ','  2133312  ','   22222   ',' 224444422 ',' 121222121 ','  2244422  ','   21112   ','  22   22  ','  11   11  ']
 p.forEach((row,y)=>[...row].forEach((v,x)=>{if(+v){c.fillStyle=['','#141327',h.color,'#fff','.'][+v]||h.color;if(v==='4')c.fillStyle='#ffffcc';c.fillRect(4+x*5,5+y*5,5,5)}}))
 c.fillStyle=h.color;for(let j=0;j<h.id-2;j++)c.fillRect(3+j*3,31-j*4,5,9)
}))
export const portrait=(id:number)=>(icons[id>2?14+id:id?13+id:11].source.resource as HTMLCanvasElement).toDataURL()
let pool:Sprite[]=[],used=0,X=0,Y=0
export function draw(id:number,x:number,y:number,w:number,h=w,color=0xffffff,r=0,a=1){
 x-=X;y-=Y
 if(x< -w||x>1280+w||y< -w||y>720+w)return
 let s=pool[used++];if(!s){s=new Sprite();s.anchor.set(.5);pool.push(s);app.stage.addChild(s)}
 s.visible=true;s.texture=id===-3?sea:id===-2?tile:id<0?Texture.WHITE:icons[id];s.position.set(x,y);s.rotation=r;s.width=w;s.height=h;s.tint=color;s.alpha=a
}
export function begin(x:number,y:number,stage=0){
 used=0;X=x-640;Y=y-360
 for(let i=Math.floor(X/384);i*384<X+1280;i++)for(let j=Math.floor(Y/384);j*384<Y+720;j++)draw(stage?-3:-2,i*384+192,j*384+192,384)
}
export function end(){for(let i=used;i<pool.length&&pool[i].visible;i++)pool[i].visible=false;app.render()}
