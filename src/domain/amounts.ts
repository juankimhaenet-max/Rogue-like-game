const groups=['','만','억','조','경','해','자','양','구','간','정','재','극','항하사','아승기','나유타','불가사의','무량대수']
function globalGroup(i:number){
 if(i<5)return ['','K','M','B','T'][i]
 let code='',k=i-5+26
 do{code=String.fromCharCode(97+k%26)+code;k=Math.floor(k/26)-1}while(k>=0)
 return code
}
// Exact decimal slicing avoids rounding up an unaffordable price. Do not pass
// formatted values back to payment, save data, or combat comparisons.
export function amountLabel(n:number|bigint,locale:'ko'|'global'='ko',places=2){
 if(typeof n==='number'&&!Number.isFinite(n))return '—'
 const sign=n<0?'−':'',ko=locale==='ko'
 if(typeof n==='number'&&Math.abs(n)<(ko?10000:1000))
  return sign+Math.abs(n).toLocaleString('ko-KR',{maximumFractionDigits:Math.min(6,Math.max(0,places))})
 const digits=(typeof n==='bigint'?(n<0n?-n:n):BigInt(Math.floor(Math.abs(n)))).toString()
 const step=ko?4:3,group=Math.floor((digits.length-1)/step),cut=digits.length-step*group
 const suffix=ko?(groups[group]??'×10^'+step*group):globalGroup(group)
 const fraction=digits.slice(cut,cut+Math.max(0,places)).replace(/0+$/,'')
 return sign+Number(digits.slice(0,cut)).toLocaleString('ko-KR')+(fraction?'.'+fraction:'')+suffix
}
export const compactAmount=(n:number)=>amountLabel(n,'ko',1)
