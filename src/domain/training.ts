export const trainingMax=9999
export function bonus(i:number,lv:number){
 const base=[5,15,10,3,10,1][i]*Math.min(5,lv)
 return base+[100,300,200,20,150,30][i]*Math.log1p(Math.max(0,lv-5)/25)/Math.log1p((trainingMax-5)/25)
}
export function quote(lv:number,count:number){
 const n=Math.min(trainingMax-lv,count)
 return {n,price:25*n*(2*lv+n+1)}
}
