type Pen=CanvasRenderingContext2D
const ink='#10162c',white='#fffef5',steel='#344868'
function kit(c:Pen){
 c.scale(c.canvas.width/100,c.canvas.height/100)
 c.lineJoin=c.lineCap='round'
 function paint(color:string,w:number){
  c.fillStyle=color;c.fill()
  if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke()}
 }
 function oval(x:number,y:number,r:number,h:number,color:string,w=0){
  c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);paint(color,w)
 }
 function box(x:number,y:number,w:number,h:number,r:number,color:string,line=0){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(color,line)
 }
 function poly(color:string,w:number,...p:number[]){
  c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();paint(color,w)
 }
 function pair(fn:()=>void){fn();c.save();c.translate(100,0);c.scale(-1,1);fn();c.restore()}
 return {oval,box,poly,pair}
}
export function bot(c:Pen,i:number){
 const {oval,box,poly,pair}=kit(c)
 const tone=['#ff6868','#ed83ee','#ff9a3f','#bd94ff','#ff435b','#ffb738','#ff80b1','#fc434e','#ffde47','#ff8335','#ff3963'][i]
 oval(50,85,35,8,'#070a2277')
 if(i===2){
  for(let n=0;n<8;n++){
   c.save();c.translate(50,50);c.rotate(n*Math.PI/4);poly(white,4,-15,-25,11,-47,14,-21);c.restore()
  }
 }
 pair(()=>{
  if(i===0)for(const y of [34,60])poly(tone,6,26,y,7,y-10,6,y+15,29,y+9)
  if(i===1||i===6)poly(tone,6,34,42,3,i===1?10:28,9,58,34,69)
  if(i===3||i===9)box(4,30,22,55,6,tone,6)
  if(i===4||i===7||i===10)poly(tone,5,16,52,5,7,39,32)
  if(i===8||i===10)poly(tone,4,21,37,5,15,9,71,27,84)
  if(i===9||i===10)box(5,58,21,30,6,steel,4)
 })
 if(i===5){box(42,10,16,24,5,steel,5);oval(50,10,8,8,'#ff4840',3)}
 if(i===3||i===9)box(18,16,64,69,12,tone,6)
 else if(i===4||i===6)poly(tone,5,12,34,50,11,88,34,50,93)
 else oval(50,52,i===1?29:34,i===1?27:33,tone,5)
 oval(42,31,12,4,'#ffffff80')
 if(i===8||i===10)poly(tone,4,29,28,23,6,40,16,50,3,60,16,77,6,71,28)
 if(i===1||i===5||i===8){
  oval(50,53,21,21,ink)
  if(i===5){box(46,38,8,18,3,white);oval(50,63,4,4,white)}
  else {oval(50,53,13,13,white);oval(50,54,7,8,'#ff3653')}
 }else{
  box(23,39,54,27,11,ink)
  pair(()=>poly('#fff9bb',0,27,43,46,50,43,58,31,56))
 }
 if(i>=7)for(const x of [36,47,58])poly(ink,0,x,70,x+8,70,x+4,79)
 if(i===10)poly(white,2,40,29,50,16,60,29,50,41)
}
export const effects=[
 (c:Pen)=>{const {oval}=kit(c);oval(50,50,46,46,'#ff244e',5);oval(50,50,32,32,'#ff7146');oval(50,50,21,21,'#fff7bf')},
 (c:Pen)=>{const {poly,oval}=kit(c);poly('#ffffff80',0,0,50,79,7,79,93);oval(78,50,21,44,white);poly(white,0,19,50,79,24,79,76)},
 (c:Pen)=>{const {poly,oval}=kit(c);for(let i=0;i<2;i++){poly(white,2,47,43,13,44,4,70,10,31,37,12,65,12);poly('#14244399',0,12,40,40,19,53,19,35,35);c.translate(100,100);c.rotate(Math.PI)}oval(50,50,18,18,ink);oval(50,50,10,10,white)},
 (c:Pen)=>{const {poly}=kit(c);poly(white,0,0,49,34,7,31,47,70,4,66,58,100,50,60,93,62,48,25,94,27,46)},
 (c:Pen)=>{const {oval}=kit(c);oval(50,50,40,40,'#ffffff35');oval(50,50,24,24,ink,3);for(let i=0;i<3;i++){c.beginPath();c.arc(50,50,32,i*2.094,i*2.094+1.65);c.strokeStyle=white;c.lineWidth=9;c.stroke()}},
 (c:Pen)=>{const {box,oval}=kit(c);box(12,12,76,76,22,white,6);oval(50,50,27,27,ink);oval(50,50,14,14,white)},
 (c:Pen)=>{const {box,oval}=kit(c);oval(50,50,30,30,'#ffffff33');for(let i=0;i<4;i++){box(47,0,6,32,2,white);c.translate(100,0);c.rotate(Math.PI/2)}},
 (c:Pen)=>{const {poly}=kit(c);poly(white,0,0,50,50,3,100,50,50,97)}
]
