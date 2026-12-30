import {looks} from '../domain/identity'

type C=CanvasRenderingContext2D
const marks=[
 new Path2D('M-6-6H6V6H-6Z'),
 new Path2D('M0 6Q-10 1-3-5Q-1-7 0-4Q2-8 5-4Q8 1 0 6'),
 new Path2D('M0-9L2-2L9 0L2 2L0 9L-2 2L-9 0L-2-2Z')
]
const returns=new Path2D('M3-3V1H-2V3L-4 0L-2-2V0H2V-3Z')
const music=new Path2D('M-2-5L6-7V3A3 2.7 0 1 1 4 0V-4L0-3V5A3 2.7 0 1 1-2 2Z')
export function lookFx(c:C,h:number,t:number,age:number,step:number,run:number,reduced:boolean){
 const {tone,shine}=looks[h]
 const pulse=reduced?0:Math.max(0,1-age*2.4)
 c.save()
 c.translate(0,-4)
 c.lineJoin=c.lineCap='round'
 c.lineWidth=1.8
 c.strokeStyle=tone
 c.globalAlpha=.68
 for(let i=0;i<3;i++){
  const start=(reduced?0:t*1.9)+i*2.0944
  c.beginPath();c.ellipse(0,0,36+7*pulse,9+3*pulse,0,start,start+1.71);c.stroke()
 }
 const now=reduced?0:t
 for(let i=0;i<8;i++){
  const a=now*1.58+i*2.39996
  const k=((now*.77+i*.191+step*.015)%1)
  const side=i%2?1:-1
  const trail=i<3&&run>.14
  const x=trail?-19-48*k:side*(35+9*Math.cos(a)+pulse*16)
  const y=trail?-1-k*23:-5-72*k
  const size=(.36+Math.sin(k*Math.PI)*.35)*(1+pulse*.42)
  c.save()
  c.translate(x,y);c.scale(size,size);c.rotate(Math.sin(a)*.45)
  c.globalAlpha=.23+Math.sin(Math.PI*k)*.72
  c.strokeStyle='#191237';c.lineWidth=2.6
  c.fillStyle=i%3===0?'#fff7c6':side>0?tone:shine
  const symbol=h===2&&i%3===1?music:marks[h]
  c.stroke(symbol);c.fill(symbol)
  if(h===0){c.fillStyle='#183163';c.fill(returns)}
  if(h===1){c.fillStyle='#fff7ea';c.beginPath();c.arc(-2.7,-2.3,1.25,0,Math.PI*2);c.fill()}
  c.restore()
 }
 c.restore()
}
