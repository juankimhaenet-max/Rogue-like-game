import slots from './data/slots.json'
import sets from './data/sets.json'
import gear from './data/gear.json'
import skills from './data/skills.json'
import combos from './data/combos.json'
import craft from './data/craft.json'
import relics from './data/relics.json'
import heroes from './data/heroes.json'
import talents from './data/talents.json'
import balance from './data/balance.json'
import rewards from './data/rewards.json'
import dropTable from './data/dropTable.json'
export {slots,sets,gear,skills,combos,craft,relics,heroes,talents,balance,rewards,dropTable}
export type Stats=Record<string,number>
export type Gear={uid:number,id:number,rank:number,lv:number,lock:boolean,fresh:boolean}
export const grades=['일반','고급','희귀','영웅','전설','신화','초월']
export const colors=['#cbd4dd','#77ffa8','#72baff','#d7a0ff','#ffaf59','#ff7379','#5fffee']
export function initial(){return {version:3,gold:0,up:[0,0,0,0,0,0],characters:['라온'],stages:['제7 발전지구'],best:0,wins:0,
 next:1,bag:[] as Gear[],load:slots.map(()=>0),presets:[[],[],[]] as number[][],alloy:0,core:0,wild:0,seen:[] as number[],known:[] as number[],autoFuse:false,
 crew:heroes.map(()=>({lv:1,star:1,frag:0,awake:0})),vault:relics.map(()=>({lv:0,rank:0,frag:0})),active:[] as number[],tree:talents.map(()=>0),free:'',seconds:0,ach:[] as number[],runs:0}}
export type Profile=ReturnType<typeof initial>
export function migrate(raw:string|null){
 const old=JSON.parse(raw||'{}')
 if(!old||typeof old!=='object'||Array.isArray(old))throw Error('잘못된 저장 형식')
 if(old.version>3)throw Error('신규 버전 저장')
 const s:Profile={...initial(),...old,version:3}
 s.up=initial().up.map((_,i)=>s.up[i]||0)
 if(!Array.isArray(s.bag)||!Array.isArray(s.characters)||!Array.isArray(s.stages))throw Error('잘못된 저장 자료')
 s.next=s.bag.reduce((next,g)=>Math.max(next,g.uid+1),s.next)
 return s
}
export function add(dst:Stats,src:object,f=1){
 for(const [k,n] of Object.entries(src))dst[k]=(dst[k]||0)+Number(n)*f
 return dst
}
export const statNames:Record<string,string>=Object.fromEntries(skills.map(s=>[s.stat,s.name]))
Object.assign(statNames,{attack:'공격%',haste:'가속%',crit:'치명%',power:'치명 피해%',hp:'체력',speed:'이동%',armor:'피해 감소',evade:'회피%',heal:'회복%',range:'범위%',petRate:'드론 가속%',magnet:'수집%',luck:'행운',element:'속성%',gold:'골드%',loot:'장비 확률%',shards:'파편 확률%',start:'시작 스킬',rare:'희귀 가중%',reroll:'재추첨',choice:'선택지',ember:'화상 연장',spread:'화염 전파',slow:'둔화',shatter:'냉기 파쇄',overflow:'초과 회복 차폐',barrier:'피격 차폐',petBolt:'드론 방전',critBolt:'치명 방전',burnBonus:'화상 추격%',status:'이상 추격%',ascend:'초월 파동'})
export const fmt=(v:object)=>Object.entries(v).filter(([,n])=>n).map(([k,n])=>(statNames[k]||k)+' '+(n>0?'+':'')+Number(n.toFixed(2))).join(' · ')
export function itemStats(x:Gear){
 const d=gear[x.id],v:Stats={}
 add(v,d.base,1+.09*x.lv+.22*x.rank);add(v,d.pass)
 if(x.rank>=2||x.lv>=5)add(v,d.extra,1+Math.floor(x.lv/10))
 if(x.rank>=4)add(v,d.pass,.5)
 if(x.rank===6)add(v,{ascend:1})
 return v
}
export function setsOn(s:Profile){return sets.map((_,i)=>s.bag.filter(g=>s.load.includes(g.uid)&&gear[g.id].set===i).length)}
export function calc(s:Profile,h:number){
 const v:Stats={},c=s.crew[h],d=heroes[h]
 add(v,{hp:d.hp+c.lv-1+3*(c.star-1),attack:(c.lv-1)*.65+(c.star-1)*1.5+s.crew.filter(x=>x.lv>=10).length,crit:c.lv>=5?3:0,evade:c.lv>=15?3:0,shield:c.star>=4?1:0})
 add(v,d.pass)
 if(c.awake)add(v,d.awake,c.awake)
 s.bag.forEach(g=>{if(s.load.includes(g.uid))add(v,itemStats(g))})
 const counts=setsOn(s)
 counts.forEach((n,i)=>sets[i].bonus.forEach((b,j)=>{if(n>=2*(j+1))add(v,b)}))
 if(counts.filter(n=>n>=2).length>=2)add(v,{haste:4,crit:3})
 s.vault.forEach((r,i)=>{
 if(!r.lv)return
 add(v,relics[i].own,.4+.1*r.lv+.15*r.rank)
 if(s.active.includes(i))add(v,relics[i].equip,1+.1*(r.lv-1)+.2*r.rank)
 if(i%3===2&&s.vault[i-1].lv&&s.vault[i-2].lv)add(v,{hp:2,attack:.5})
 })
 if(s.active.some(i=>s.active.some(j=>i!==j&&Math.floor(i/3)===Math.floor(j/3))))add(v,{element:12,haste:3})
 talents.forEach((t,i)=>add(v,{[t.stat]:s.tree[i]*t.value}))
 return v
}
export function give(s:Profile,id:number,rank=0){
 const g={uid:s.next++,id,rank,lv:0,lock:false,fresh:true}
 s.bag.push(g);if(!s.seen.includes(id))s.seen.push(id);return g
}
export const spare=(s:Profile,g:Gear)=>!g.lock&&!s.load.includes(g.uid)&&!s.presets.some(p=>p.includes(g.uid))
export const price=(lv:number)=>({gold:5*lv*(lv+1),alloy:lv*(lv+1)/2})
export function pay(s:Profile,g:number,a=0,c=0){
 if(s.gold<g||s.alloy<a||s.core<c)return false
 s.gold-=g;s.alloy-=a;s.core-=c;return true
}
export function upgrade(s:Profile,g:Gear,lv:number){
 if(!s.bag.includes(g)||lv<0||lv>balance.gearCaps[g.rank]||!Number.isInteger(lv))return false
 const a=price(g.lv),b=price(lv)
 if(!pay(s,b.gold-a.gold,b.alloy-a.alloy))return false
 g.lv=lv;return true
}
export function materials(s:Profile,g:Gear){
 if(g.rank>=6||!spare(s,g))return []
 const high=g.rank>=4
 const list=s.bag.filter(x=>x!==g&&spare(s,x)&&x.rank===g.rank&&(high?gear[x.id].slot===gear[g.id].slot:x.id===g.id))
 return list.length>=(high?1:2)?[g,...list.slice(0,high?1:2)]:[]
}
export function parts(s:Profile,i:number){return craft[i].input.map(id=>s.bag.find(x=>x.id===id&&spare(s,x)))}
export function consume(s:Profile,arr:Gear[],recipe=-1){
 if(!arr.length||new Set(arr).size!==arr.length||arr.some(x=>!s.bag.includes(x)||!spare(s,x)))return false
 const g=arr[0],spec=craft[recipe]
 const check=spec?parts(s,recipe):recipe===-1?materials(s,g):recipe===-2?[g]:[]
 if(!check.length||arr.length!==check.length||check.some((x,i)=>x!==arr[i]))return false
 if(!pay(s,0,0,spec?2:recipe===-1&&g.rank>=4?g.rank-2:0))return false
 for(const x of arr)upgrade(s,x,0)
 s.bag=s.bag.filter(x=>!arr.includes(x))
 if(recipe===-2){s.alloy+=3*(1+g.rank);if(g.rank>=3)s.core++}
 else give(s,spec?spec.out:g.id,spec?Math.max(2,...arr.map(x=>x.rank)):g.rank+1)
 return true
}
export function bulk(s:Profile){
 let n=0
 for(let r=0;r<3;r++){
 const bins=new Map<number,Gear[]>()
 for(const x of s.bag)if(x.rank===r&&spare(s,x)){const a=bins.get(x.id)||[];a.push(x);bins.set(x.id,a)}
 const used=new Set<Gear>()
 for(const a of bins.values())while(a.length>=3){
 const g=a.splice(0,3);for(const x of g){upgrade(s,x,0);used.add(x)}
 give(s,g[0].id,r+1);n++
 }
 s.bag=s.bag.filter(x=>!used.has(x))
 }
 return n
}
export function train(s:Profile,i:number,action:string){
 const c=s.crew[i],d=heroes[i],owned=s.characters.includes(d.name)
 if(action==='lv'&&owned&&c.lv<balance.maxHero&&pay(s,15*c.lv,2*c.lv)){c.lv++;return true}
 if(action==='awake'&&owned&&c.awake<2&&c.lv>=10*(c.awake+1)&&c.star>=4+c.awake*3&&pay(s,250,20,3)){c.awake++;return true}
 if(action!=='star'||(owned?c.star>=7:i<3))return false
 const cost=owned?c.star*3:balance.shardCost,n=Math.min(cost,c.frag)
 if(cost-n>s.wild)return false
 c.frag-=n;s.wild-=cost-n
 if(owned)c.star++;else s.characters.push(d.name)
 return true
}
export function relic(s:Profile,i:number,action:string){
 const v=s.vault[i]
 if(action==='equip'&&v.lv){
 if(s.active.includes(i))s.active=s.active.filter(j=>j!==i)
 else if(s.active.length<3)s.active.push(i);else return false
 }else if(action==='lv'&&v.lv<5){
 if(!v.lv){if(v.frag<3)return false;v.frag-=3}
 else if(!pay(s,v.lv*30,v.lv*4))return false
 v.lv++
 }else if(action==='rank'&&v.lv&&v.rank<4&&v.frag>=4&&pay(s,50,0,1)){v.rank++;v.frag-=4}
 else return false
 return true
}
export function talent(s:Profile,i:number){
 if(i<0){s.tree.forEach(n=>s.gold+=50*n*(n+1));s.tree.fill(0);return true}
 if(s.tree[i]>=talents[i].max||i%2&&!s.tree[i-1]||!pay(s,100*(s.tree[i]+1)))return false
 s.tree[i]++;return true
}
export function loot(s:Profile,n:number,h=0){
 const v=calc(s,h),rand=Math.random
 let count=0,cores=0,frags=0
 for(let j=0;j<n;j++){
 const amount=1+Number(rand()<dropTable.bonus+(v.loot||0)/100)
 for(let k=0;k<amount;k++){
 let a=rand(),rank=0
 while(rank<5&&(a-=dropTable.grades[rank])>0)rank++
 give(s,Math.floor(rand()*48),rank);count++
 }
 const id=Math.floor(rand()*8)
 s.crew[id].frag+=s.characters.includes(heroes[id].name)?3:2
 const qty=rand()<.3+(v.shards||0)/100?4:2
 s.vault[Math.floor(rand()*30)].frag+=qty;frags+=qty
 if(rand()<.28)cores++
 }
 s.core+=cores;s.wild+=n;s.alloy+=n*rewards.alloy
 const fused=s.autoFuse?bulk(s):0
 return '장비 '+count+' · 합금 '+n*rewards.alloy+' · 코어 '+cores+' · 범용 조각 '+n+' · 유물 조각 '+frags+(fused?' · 합성 '+fused:'')
}
export function settle(s:Profile,t:number,elite:number,boss:number,won:boolean,h:number,kills:number){
 const minutes=t/60,old=Math.floor(s.seconds/60/rewards.milestone)
 s.seconds+=t;s.runs++
 let n=Math.floor(minutes/rewards.minutes)+elite*rewards.elite+boss*rewards.boss+Number(won)*rewards.win+Math.floor(s.seconds/60/rewards.milestone)-old
 ;[kills>=100,kills>=5000,minutes>=2,won].forEach((ok,i)=>{if(ok&&!s.ach.includes(i)){s.ach.push(i);n+=3;s.core++}})
 return n?loot(s,n,h):'3분 생존 또는 강적 처치로 보급 획득'
}
export function freeBox(s:Profile){
 const date=new Date().toDateString()
 if(s.free===date)return ''
 s.free=date;s.core+=2;s.wild+=3;s.vault[0].frag+=3
 return loot(s,rewards.free)+' · 첫 유물 조각 3 · 코어 2 · 범용 3'
}
export class Build{
 v:Stats;rank=skills.map(()=>0);evo=new Set<number>();rolls=1
 constructor(public profile:Profile,public hero:number){
 this.v=calc(profile,hero)
 this.rolls+=Math.floor(this.v.reroll||0)
 if(this.v.start)this.take(0)
 }
 take(id:number){
 const d=skills[id]
 if(!this.allowed(id))return false
 this.rank[id]++
 const gains=id===26?[1,0,0,0,1]:[1,.25,.25,.25,.5]
 add(this.v,{[d.stat]:d.amount*gains[this.rank[id]-1]})
 combos.forEach((c,i)=>{if(this.rank[c.a]>=skills[c.a].max&&this.rank[c.b])this.evo.add(i)})
 return true
 }
 allowed(i:number){
 const d=skills[i]
 return this.rank[i]<d.max&&(d.requires<0||this.rank[d.requires])&&(d.exclude<0||!this.rank[d.exclude])
 }
 recommend(i:number){
 return !!this.v[skills[i].stat]||combos.some(c=>c.a===i&&this.rank[c.b]||c.b===i&&this.rank[c.a])||[0,5,18,16,17,2,24,29][this.hero]===i
 }
 offers(){
 const weight=(i:number)=>skills[i].weight*(this.recommend(i)?2:1)*(skills[i].rarity>1?1+(this.v.rare||0)/100:1)
 const candidates=skills.filter(d=>this.allowed(d.id)).map(d=>({id:d.id,key:-Math.log(Math.random())/weight(d.id)})).sort((a,b)=>a.key-b.key)
 const count=this.v.choice||this.v.luck&&Math.random()<.45?4:3
 const owned=candidates.find(x=>this.rank[x.id]>0&&combos.some(c=>c.a===x.id&&this.rank[c.b]))??candidates.find(x=>this.rank[x.id]>0)
 const selected=owned?[owned,...candidates.filter(x=>x!==owned)]:candidates
 return selected.slice(0,count).map(x=>x.id+12)
 }
}
