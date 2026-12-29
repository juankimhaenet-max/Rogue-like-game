// Use a single background per collection so the offline build never duplicates a raster in every button.
export function badge(kind:string,width:number,height:number,x:number,y:number,w:number,h:number){
 return '<svg class="'+kind+'" aria-hidden="true" viewBox="0 0 48 48" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"><rect width="48" height="48" fill="none"/></svg>'
}
const rows=[0,217,420,623,812,992]
const skillImages=Array.from({length:40},(_,i)=>{
 const col=i%8,row=Math.floor(i/8)
 return badge('ability talent-art',1586,992,198.25*col,rows[row],198.25,rows[row+1]-rows[row])
})
const kit=Array.from({length:18},(_,i)=>i%6<3&&(i<6||i>=12)
 ?badge('ability kit-art signature-art',3,2,i%6,Number(i>=12),1,1)
 :badge('ability kit-art',6,3,i%6,Math.floor(i/6),1,1))
export const ability=(id:number,evolved=false)=>id>=12?skillImages[id-12]:kit[id+(evolved&&id<6?12:0)]
