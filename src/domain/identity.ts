import type {Profile} from '../meta'
import {difficulties,endStage,rules} from './campaign'
import looks from '../data/looks.json'
export {looks}

export const defaultIdentity=()=>({name:'',avatar:-1,frame:0,effects:[false,false,false]})
export type Identity=ReturnType<typeof defaultIdentity>
export const frames=[
 {title:'네온 러너',tone:'#8ac3ff',shine:'#b9ecff'},
 ...looks,{title:'러시 크루',tone:'#ffbd37',shine:'#fff3a5'},
 {title:'서버 트리오',tone:'#ff629e',shine:'#74ffea'}
]
export const frameReady=(s:Profile,i:number)=>i===0||i===5&&s.weekly.trios>0||
 i===4&&s.beta.unlocked||!!looks[i-1]&&s.beta.claims.includes(looks[i-1].id)
export function validName(name:string){
 return /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 _-]{2,12}$/u.test(name)
}
export function avatarReady(s:Profile,heroNames:string[],i:number){
 return Number.isInteger(i)&&(i===-1||i>=0&&i<3&&s.characters.includes(heroNames[i])||
  i>=3&&i<6||i>=6&&i<6+rules.chapters.length&&s.run.best>=(i-5)*rules.length)
}
export function normalizeIdentity(s:Profile,names:string[],raw?:Partial<Identity>){
 const next=defaultIdentity()
 if(typeof raw?.name==='string'&&validName(raw.name.trim()))next.name=raw.name.trim()
 if(typeof raw?.avatar==='number'&&avatarReady(s,names,raw.avatar))next.avatar=raw.avatar
 if(Number.isInteger(raw?.frame)&&frameReady(s,Number(raw?.frame)))next.frame=Number(raw?.frame)
 next.effects=looks.map((_,i)=>raw?.effects?.[i]===true&&frameReady(s,i+1))
 return next
}
export function highestClear(n:number){
 if(!n)return '첫 돌파 전'
 const pos=(n-1)%endStage
 return difficulties[Math.floor((n-1)/endStage)].name+' '+(1+Math.floor(pos/rules.length))+'-'+(pos%rules.length+1)
}
