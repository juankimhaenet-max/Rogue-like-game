import {menuHeader,amount} from './presentation/menuHeader'
import {canInvest,canCraft,routeHint,gates} from './domain/progression'
import {decision} from './presentation/decision'
import {salvage} from './presentation/salvage'
import {partsFor} from './domain/pilotGrowth'
import {lobbyIcon} from './presentation/lobbyArt'
import signatures from './data/signatures.json'
import {gearLibrary,skillLibrary,skillNote,evolutionLibrary} from './presentation/library'
import weapons from './data/weapons.json'
import {openDetail} from './presentation/dock'
import {autoEquip} from './domain/autoEquip'
import {allCombos,fieldSkills} from './domain/arsenal'
import {availableCount} from './domain/discovery'
import {traitText} from './domain/traits'
import {basePower,level,rules} from './domain/campaign'
import {dropWait} from './application/expedition'
import {skillText} from './presentation/skillText'
import {ability} from './ability'
import {gearGuide} from './presentation/gearGuide'
import {gearArt} from './gearArt'
import * as M from './meta'
import {dress,portrait} from './render'
import unlocks from './data/unlocks.json'
const {gear,grades,colors,slots,sets,fmt,heroes,skills,combos,craft,balance}=M
export const legacy=(i:number)=>unlocks.characters[i]?.desc||fmt(heroes[i].pass)
export const hint=(i:number)=>i===0?'기본 지급':i===1?'50초 생존':i===2?'최종 보스 처치':'다이아 '+balance.shardCost+'개'
const tone=(r:number,t:string)=>'<span style="color:'+colors[r]+'">'+t+'</span>'

export function describe(i:number,rank=0){
 return skillText(i,rank+1,balance.sortie.cap)
}
export function base(s:M.Profile,hero:number,select:(i:number)=>void,save:()=>void,launch:()=>void,tab=0,onTab?:(id:number)=>void,skillsHome?:()=>void){
 const panel=document.querySelector('section')!
 let uid:number|undefined=s.load.find(Boolean)||s.bag[0]?.uid,who=hero,filter=-1,rank=-1,order=0,notice='',preset=0,sheet=false
 const tabs=['장비','조립','대원','유물','특성','장비 도감','스킬 도감','진화']
 // Don't tear down the filters, scroll position or a comparison sheet on every kill.
 const inventoryState=()=>[s.next,s.core,s.run.best,s.armory.parts,level(s.run),sheet?s.gold:0,sheet?s.alloy:0].join('/')
 function dropHint(){
  const left=dropWait(s)
  return '로비 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' 후 · 전투 30초 생존'
 }
 let state=''
 function render(keep=true,refresh=false){
 onTab?.(tab)
 const scroll=keep?panel.querySelector('.catalog')?.scrollTop||0:0
 const detailScroll=refresh&&sheet?panel.querySelector('.detail')?.scrollTop||0:0
 panel.hidden=false;panel.className=tab===0?'base gear-screen':tab===2?'base crew-room':'base'
 panel.classList.add('rush-panel')
 panel.dataset.room=String(tab)
 const skillSection=[4,6,7].includes(tab)
 const caption=skillSection?['특성 투자 '+s.tree.reduce((a,n)=>a+n,0)+'회','전투 해금 '+availableCount(s)+' / '+fieldSkills.length,'스킬 조합 '+allCombos.length+'종'][[4,6,7].indexOf(tab)]:
  tab===2?'합류한 대원 '+s.characters.length+' / '+heroes.length:tab===5?'수집 '+s.seen.length+' / '+gear.length:'보유 장비 '+s.bag.length+'개'
 panel.innerHTML='<article>'+menuHeader(skillSection?'skills':'equipment',tabs[tab],caption,s)+'<nav></nav><div class="columns"><div class="catalog"></div><div class="detail"></div></div><div class="note" role="status"></div></article>'
 const el=(name:string)=>panel.querySelector<HTMLElement>(name)!
 const list=el('.catalog'),side=el('.detail')
 const confirmBuild=(title:string,message:string,action:string,run:()=>string|false)=>{
  decision(tab===4?'bolt':'bag',title,message,action,()=>{
   const result=run()
   notice=result||'보유 재화와 장비를 다시 확인하세요.'
   if(result)save()
   render(true,true)
  })
  return 'exit'
 }
 const mergeAll=()=>{
  const copy=structuredClone(s),n=M.bulk(copy)
  if(!n)return '합성할 장비가 부족해요'
  return confirmBuild('일괄 합성','일반~희귀 여분 장비로 '+n+'회 합성\n가방 '+s.bag.length+'개 → '+copy.bag.length+'개\n장착·잠금·프리셋 장비는 남겨 둬요.','합성하기',()=>M.bulk(s)+'회 합성 완료')
 }
 const text=(t:string,parent=side)=>{const p=document.createElement('div');p.innerHTML=t;parent.append(p);return p}
 const btn=(label:string,fn:()=>unknown,where:HTMLElement=side,disabled=false,on=false)=>{
 const b=document.createElement('button');b.innerHTML=label;b.disabled=disabled;if(on)b.className='selected'
 b.onclick=()=>{notice='';const a=fn();if(a==='exit')return
 if(typeof a==='string')notice=a
 if(a===false)notice='재료 또는 해금 조건을 확인하세요.'
 save();render(where!==el('nav')&&!where.matches('.gear-bar,.outfit'))}
 where.append(b);return b}
 function dropdown(names:string[],value:number,change:(i:number)=>void,where:HTMLElement){
 const e=document.createElement('select');names.forEach(n=>e.add(new Option(n)));e.selectedIndex=value;e.onchange=()=>{change(e.selectedIndex);render(false)};where.append(e)
 }
 if(skillSection)btn('자동 스킬',()=>{skillsHome?.();return 'exit'},el('nav'))
 for(const i of skillSection?[4,6,7]:[0,2,1,5]){
  btn(i===0?'장비창':i===4?'전투 특성':tabs[i],()=>{tab=i;sheet=false;return ''},el('nav'),false,i===tab)
 }
 el('.note').textContent=notice||(['',canCraft(s)?'장착·잠금·프리셋 장비는 재료로 사용되지 않습니다.':routeHint(gates.craft,120)+' 시 조립 해금','대원 변경 후에도 장비는 유지됩니다.','',canInvest(s)?'같은 계열의 앞 특성을 먼저 강화하세요.':routeHint(gates.talent,60)+' + 전투 1회 정산','획득한 장비는 합성 후에도 기록됩니다.',tab===6?skillNote(s):'','무기 진화는 전투에서만 가능해요.'][tab])
 const counts=M.setsOn(s)
 const gearName=(g:M.Gear)=>tone(g.rank,gear[g.id].name)+'　'+grades[g.rank]+' +'+g.lv
 const spareBySlot=new Map<number,number>()
 for(const g of s.bag)if(g.id<48&&M.spare(s,g)){
  const key=g.rank*slots.length+gear[g.id].slot
  spareBySlot.set(key,(spareBySlot.get(key)||0)+1)
 }
 const available=(g:M.Gear)=>(spareBySlot.get(g.rank*slots.length+gear[g.id].slot)||0)+Number(g.id>=48&&M.spare(s,g))
 const forge=(g:M.Gear)=>g.rank<M.maxRank&&M.spare(s,g)&&s.core>=rules.cores[g.rank]&&available(g)>=rules.fusion[g.rank]
 if(tab===0){
 dress(s)
 if(uid!==undefined&&!s.bag.some(x=>x.uid===uid))uid=s.bag[0]?.uid
 const v=M.calc(s,hero),power=(a:M.Stats)=>basePower(s.run,a,s.up)
 el('.note').classList.toggle('empty-hint',!notice)
 el('.note').textContent=notice||'빈 칸으로 부위 필터 · 장비를 눌러 비교'
 const bar=document.createElement('div');bar.className='gear-bar'
 el('.columns').before(bar)
 bar.innerHTML='<b>'+lobbyIcon('cross')+'<span><small>기본 전투력</small>'+amount(power(v))+'</span></b>'
 btn('등급표',()=>gearGuide(s),bar)
 btn('세트 · 편성',()=>{uid=undefined;sheet=true},bar)
 btn('전체 보기',()=>{filter=rank=-1;sheet=false},bar)
 const tile=(g:M.Gear)=>'<div class="gear-pic" data-rank="'+g.rank+'" style="--grade:'+colors[g.rank]+'">'+gearArt(g.id)+(g.rank>=M.mythicRank?'<span class="gear-grade">'+grades[g.rank]+'</span>':'')+'<small>+'+g.lv+'</small></div>'
 {
 const outfit=text('',list);outfit.className='outfit';bar.before(outfit)
 const avatar=btn('<img alt="" src="'+portrait(hero)+'"><b>'+heroes[hero].name+' <i> · '+heroes[hero].job+' Lv.'+s.crew[hero].lv+'</i></b><small>대원 변경 ›</small>',()=>{
 const dialog=document.createElement('dialog')
 dialog.className='swap-hero'
 dialog.innerHTML='<h3>전투 대원 선택</h3><p>장착한 장비는 모든 대원이 공유합니다.</p>'
 heroes.forEach((h,i)=>{
 const pick=document.createElement('button')
 pick.innerHTML='<img src="'+portrait(i)+'" alt=""><span><b>'+h.name+' · '+h.job+'</b><small>'+weapons[i].name+' · '+(s.characters.includes(h.name)?traitText[i]:hint(i))+'</small></span>'+ability(i)
 pick.setAttribute('aria-pressed',String(i===hero))
 pick.disabled=!s.characters.includes(h.name)
 pick.onclick=()=>{hero=who=i;select(i);save();dialog.close();render()}
 dialog.append(pick)
 })
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 },outfit)
 avatar.className='gear-hero'
 s.load.forEach((u,i)=>{
 const g=s.bag.find(x=>x.uid===u)
 const b=btn(g?tile(g)+gear[g.id].name:'<div class="vacant">'+gearArt(i*6)+'</div>'+slots[i],()=>{
 if(g){uid=u;g.fresh=false;sheet=true}
 else{sheet=false;filter=i;rank=-1;uid=undefined}
 },outfit,false,!!u&&uid===u)
 if(!g)b.className='empty'
 })
 }
 {
 const controls=document.createElement('div');controls.className='filters';list.before(controls)
 dropdown(['전체 부위',...slots],filter+1,i=>{filter=i-1;uid=undefined},controls)
 dropdown(['전체 등급',...grades],rank+1,i=>{rank=i-1;uid=undefined},controls)
 dropdown(['신규순','등급순','강화순','세트순'],order,i=>{order=i;uid=undefined},controls)
 const inv=s.bag.filter(g=>(filter<0||gear[g.id].slot===filter)&&(rank<0||rank===g.rank)).sort((a,b)=>[b.uid-a.uid,b.rank-a.rank,b.lv-a.lv,gear[a.id].set-gear[b.id].set][order])

 const grid=text('',list);grid.className='gear-grid'
 const piles=new Map<string,M.Gear[]>()
 for(const g of inv){
 const key=g.lv||!M.spare(s,g)?'u'+g.uid:g.id+'-'+g.rank
 const stack=piles.get(key)
 if(stack)stack.push(g);else piles.set(key,[g])
 }
 for(const stack of piles.values()){
 const g=stack.find(x=>x.uid===uid)||stack[0]
 const tag=s.load.includes(g.uid)?'장착':g.lock?'잠금':g.fresh?'NEW':forge(g)?'합성':''
 const b=btn(tile(g)+gear[g.id].name+(stack.length>1?' ×'+stack.length:'')+(tag?'<em>'+tag+'</em>':''),()=>{uid=g.uid;g.fresh=false;sheet=true},grid,false,g.uid===uid)
 b.setAttribute('aria-label',gear[g.id].name+' '+grades[g.rank]+' +'+g.lv+' '+tag)
 }
 if(!inv.length){
  const empty=text(lobbyIcon('bag')+'<div><b>'+(s.bag.length?'조건에 맞는 장비가 없어요':'첫 장비를 모아 보세요')+'</b><br>'+(s.bag.length?'다른 부위나 등급을 선택하세요':'<div class="next-drop">'+dropHint()+'</div>')+'</div>',list)
  empty.className='empty-bag'
  const action=s.bag.length?btn('필터 해제',()=>{filter=rank=-1;uid=undefined},empty):
   btn('전투 시작',()=>{launch();return 'exit'},empty)
  action.className='bag-action'+(s.bag.length?'':' primary')
 }
 }
 const tools=document.createElement('div');tools.className='bag-tools'
 el('.columns').after(tools)
 const canMerge=Array.from(spareBySlot).some(([key,n])=>{
  const tier=Math.floor(key/slots.length)
  return tier<3&&n>=rules.fusion[tier]
 })
 btn('일괄 합성',mergeAll,tools,!canMerge)
 btn('자동 장착',()=>{const gain=autoEquip(s,hero);return gain?'기본 전투력 +'+gain:'전투력이 오르는 교체가 없어요'},tools,!s.bag.length).className='primary'
 const split=(g?:M.Gear)=>{
  salvage(s,msg=>{uid=s.bag[0]?.uid;sheet=false;notice=msg;save();render()},g)
  return 'exit'
 }
 btn('분해',()=>split(),tools,!s.bag.some(g=>M.spare(s,g)))
 btn('정렬',()=>{order=(order+1)%4;return ['신규순','등급순','강화순','세트순'][order]},tools,s.bag.length<2)
 side.hidden=!sheet
 if(sheet){
 const cover=document.createElement('div')
 cover.className='gear-cover'
 cover.onclick=()=>{sheet=false;render()}
 side.before(cover)
 for(const child of panel.querySelectorAll<HTMLElement>('article > :not(.columns),.catalog,.filters'))child.inert=true
 const close=btn('닫기',()=>{sheet=false},side);close.className='close-gear'
 if(notice)text(notice,side)
 }
 const g=s.bag.find(x=>x.uid===uid)
 if(g){
 const d=gear[g.id],worn=s.load[d.slot]===g.uid,slot=d.slot,cap=balance.gearCaps[g.rank],after={...s,load:s.load.slice()}
 after.load[slot]=worn?0:g.uid
 const next=M.calc(after,hero),delta=M.add({...next},v,-1)
 const previous=s.bag.find(x=>x.uid===s.load[slot])
 const change=power(next)-power(v)
 const title=text(gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' 세트 · '+(worn?'장착 중':previous?'교체 대상 '+gear[previous.id].name:'빈 슬롯')+'<br>'+fmt(M.itemStats(g))+'<br><strong>'+(worn?'해제':'장착')+' 시 기본 전투력 '+power(v)+' → '+power(next)+' <b class="'+(change<0?'loss':'gain')+'">'+(change>0?'+':'')+change+'</b></strong>')
 title.className='gear-summary'
 const row=text('');row.className='gear-actions'
 btn('상세 정보',()=>{
 const dialog=document.createElement('dialog')
 dialog.className='swap-hero gear-inspect'
 dialog.innerHTML=gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' · '+d.source.replace('보급 · ','')+'<p>기본 '+fmt(d.base)+'<br>고유 '+fmt(d.pass)+'<br>희귀 또는 +5　'+fmt(d.extra)+'<br>전설부터 고유 효과 ×1.5 · 초월 파동</p>'
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 },row)
 btn(worn?'해제':'장착',()=>{s.load=after.load;g.fresh=false;sheet=false;return d.name+(worn?' 해제 완료':' 장착 완료')},row).className='primary'
 btn(g.lock?'잠금 해제':'잠금',()=>{g.lock=!g.lock},row)
 const parts=partsFor(g.rank)
 btn('분해 · 부품 +'+parts,()=>split(g),row,!M.spare(s,g))
 text('<b>능력치 변화</b>　'+(fmt(delta)||'변화 없음')+'<br>전투 추가 피해 +'+M.fieldPower(s)+'% → +'+M.fieldPower(after)+'%')
 let max=g.lv
 while(max<cap&&s.gold>=M.price(max+1).gold-M.price(g.lv).gold&&s.alloy>=M.price(max+1).alloy-M.price(g.lv).alloy)max++
 const info=(n:number)=>{let a=M.price(n),b=M.price(g.lv);return (a.gold-b.gold)+' G · 다이아 '+(a.alloy-b.alloy)}
 text('전투 피해 · 5강까지 단계당 +0.75% / 이후 +0.25%<br>강화 한도 +'+cap+' · +5 또는 희귀부터 '+fmt(d.extra)+'<br>전설 고유 효과 ×1.5 · '+(g.rank>M.mythicRank?'초월 파동 +'+(g.rank-M.mythicRank):'초월부터 파동 발생'))
 for(const n of [...new Set([Math.min(cap,g.lv+1),Math.min(cap,g.lv+5),max])])if(n>g.lv)btn('+'+n+(n===max?' 최대':'')+'　'+info(n)+'<br>'+fmt(M.itemStats({...g,lv:n})),()=>M.upgrade(s,g,n),side,n>max)
 btn('초기화 · '+M.price(g.lv).gold+' G / 다이아 '+M.price(g.lv).alloy+' 반환',()=>M.upgrade(s,g,0),side,!g.lv)
 const mat=M.materials(s,g)
 if(g.rank<M.maxRank){
  const size=rules.fusion[g.rank],cost=rules.cores[g.rank],to=grades[g.rank+1]
  const why=g.lock?'잠금 해제 후 합성 가능':!M.spare(s,g)?'장착 및 편성 해제 필요':'같은 부위 '+available(g)+'/'+size
  btn('합성 → '+to+' · '+why+(cost?'<br>레드다이아 '+cost:''),()=>{
   return confirmBuild(to+' '+d.name,mat.map(x=>gear[x.id].name+' #'+x.uid).join(' + ')+'\n'+(cost?'레드다이아 '+cost+'개 소모 · ':'')+'강화 비용 반환','합성하기',()=>{
    if(!M.consume(s,mat))return false
    uid=s.next-1;return to+' '+d.name+' 합성 완료'
   })
  },side,!forge(g))
  const batch=M.fusionBatch(s,g),count=batch.length/size
  if(count>1)btn(to+' '+count+'개 한 번에 합성 · 레드다이아 '+count*cost,()=>{
   const totals=new Map<string,number>()
   for(const x of batch)totals.set(gear[x.id].name,(totals.get(gear[x.id].name)||0)+1)
   const preview=Array.from(totals,([name,n])=>name+' ×'+n).join(', ')
   return confirmBuild(to+' '+count+'개 합성',grades[g.rank]+' '+slots[slot]+' '+batch.length+'개와 레드다이아 '+count*cost+'개를 사용해 '+to+' '+count+'개를 만들까요?\n소모 장비 · '+preview+'\n강화·잠금·편성·장착·조립 장비는 제외됩니다.','합성하기',()=>{
    if(!M.fuseBatch(s,batch))return false
    uid=s.next-count;return to+' '+count+'개 합성 완료'
   })
  })
 }else text('★ '+grades[g.rank]+' · 최고 등급')
 }
 text('<h3>세트 공명</h3>'+sets.map((q,i)=>q.name+' '+counts[i]+'　'+q.bonus.map((x,j)=>tone(counts[i]>=(j+1)*2?1:0,(j+1)*2+' · '+fmt(x))).join(' / ')).join('<br>')+'<br>2종 이상 2세트 혼합 시 가속 +4% · 치명 +3%')
 const r=text('');dropdown(['편성 A','편성 B','편성 C'],preset,i=>preset=i,r)
 btn('저장',()=>{s.presets[preset]=s.load.slice();return '프리셋 저장 완료'},r)
 btn('적용',()=>{s.load=s.presets[preset].slice()},r,!s.presets[preset].length)
 btn('비우기',()=>{s.presets[preset]=[]},r)
 }
 if(tab===1){
 btn('등급표 · 신화 드롭 확률',()=>gearGuide(s),list)
 text('<h3>특수 제작</h3>부품 2개와 레드다이아 2개를 소비합니다. 높은 쪽 등급을 계승하며 최소 희귀입니다. 강화 비용은 반환됩니다.',list)
 craft.forEach((r,i)=>{
 const a=M.parts(s,i),d=gear[r.out]
 btn(gearArt(d.id)+'<b>'+d.name+'</b>　'+r.input.map((id,j)=>tone(a[j]?1:0,gear[id].name)).join(' + ')+'<br>'+fmt(d.pass),()=>confirmBuild(d.name+' 조립',a.map(x=>gear[x!.id].name+' #'+x!.uid).join(' + ')+'\n레드다이아 2개 소모\n결과 · '+grades[Math.max(2,...a.map(x=>x!.rank))]+' '+d.name,'조립하기',()=>M.consume(s,a as M.Gear[],i)&&d.name+' 조립 완료'),list,!canCraft(s)||a.some(x=>!x)||s.core<2)
 })
 const temp=structuredClone(s),n=M.bulk(temp)
 text('<h3>일괄 합성</h3>같은 부위 일반 3 / 고급 3 / 희귀 4개 → 상위 1개. 영웅부터 장비 상세에서 직접 합성합니다.<br>예상 '+n+'회 · '+s.bag.length+' → '+temp.bag.length+'개')
 btn('일괄 합성',mergeAll,side,!n)
 btn('획득 시 자동 합성 '+(s.autoFuse?'ON':'OFF'),()=>{s.autoFuse=!s.autoFuse})
 text('<h3>신화 → 초월 → 불멸 → 영원</h3>초월부터는 합성 전용입니다. 장비창에서 같은 부위의 미강화 영웅·전설 장비를 여러 개 합성할 수 있어요. 잠금·편성·장착·조립 장비는 일괄 합성에서 제외됩니다.')
 }
 if(tab===2){
 heroes.forEach((d,i)=>btn('<img src="'+portrait(i)+'" alt=""><b>'+d.name+'</b><small>'+(s.characters.includes(d.name)?'★'+s.crew[i].star+' Lv.'+s.crew[i].lv:hint(i))+'</small>',()=>{who=i},list,false,i===who))
 const d=heroes[who],c=s.crew[who],own=s.characters.includes(d.name)
 const bio=text(`<div class="bio-title"><div><h3>${d.name} <i>${d.alias}</i></h3><b>${d.job} · ★${c.star} Lv.${c.lv}</b></div><span>${hero===who?'선택 중':own?'합류 완료':'미합류'}</span></div>
 <div class="crew-quote">“${d.line}”</div><p>${d.story}</p>
 <div class="crew-traits"><b>${traitText[who]}</b><b>${legacy(who)}</b></div>
 <div class="crew-tech">${ability(d.weapon)}<div><b>${d.skill} · ${(6-.28*c.star).toFixed(2)}초마다</b><br>${signatures[who].summary}</div></div>`)
 bio.className='crew-bio'
 if(!own){
  btn(hint(who)+' 시 합류',()=>{},side,true).className='crew-gate'
 }else{
  btn(hero===who?'현재 전투 대원':d.name+' 선택',()=>{select(who);hero=who;return d.name+' 선택 완료'},side,hero===who).className='primary'
  btn(c.lv>=20?'Lv.20 · 최고 레벨':'Lv.'+c.lv+' → '+(c.lv+1)+' · '+15*c.lv+' G / 다이아 '+2*c.lv,()=>M.train(s,who,'lv'),side,c.lv>=20)
  btn(c.star===7?'★7 · 최고 등급':'승성 · 다이아 '+3*c.star,()=>M.train(s,who,'star'),side,c.star===7)
  btn(c.awake===2?'최종 각성 완료':'각성 · Lv.'+10*(1+c.awake)+' / '+(4+3*c.awake)+'성 · 250 G / 다이아 20 / 레드다이아 3',()=>M.train(s,who,'awake'),side,c.awake===2)
 }
 text('<details class="crew-growth"><summary>성장 효과 · 각성 '+c.awake+'/2</summary>기본 체력 '+d.hp+' · 성장 시 체력 +1 / 공격 +0.65%<br>Lv.5 치명 +3% · Lv.10 전원 공격 +1% · Lv.15 회피 +3%<br>4성 차폐 · 5성 후광 · 각성 '+fmt(d.awake)+'<br>전원 공격 보너스 +'+s.crew.slice(0,heroes.length).filter(x=>x.lv>=10).length+'%</details>')
 }
 if(tab===4){
 const art=[2,1,6,25,4,26,16,3,29,13,27,8]
 M.talents.forEach((d,i)=>{
  const capped=s.tree[i]>=d.max,locked=!!(i%2&&!s.tree[i-1])
  const title='<div><b>'+d.branch+' · '+fmt({[d.stat]:d.value})+'</b><small>'+s.tree[i]+' / '+d.max+'</small></div>'
  btn(ability(art[i]+12)+title+'<strong>'+(capped?'완료':locked?'선행 필요':(s.tree[i]+1)*100+' G')+'</strong>',()=>M.talent(s,i),list,!canInvest(s)||capped||locked)
 })
 text('<h3>전투 특성</h3>전투에만 적용돼요. 각 계열의 첫 특성을 강화하면 다음 특성이 열립니다. 로비 강화는 유지됩니다.<br>투자액 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G')
 btn('전체 반환 및 재배분',()=>confirmBuild('전투 특성 초기화','투자한 골드 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G를 전부 돌려받아요.\n로비 강화와 자동 스킬은 유지돼요.','초기화',()=>M.talent(s,-1)&&'특성 투자 골드를 돌려받았어요.'),side,!s.tree.some(Boolean))
 }
 if(tab===5)gearLibrary(s,list,side)
 if(tab===6)skillLibrary(s,list,side,describe)
 if(tab===7)evolutionLibrary(s,list,side)
 list.scrollTop=scroll
 if(detailScroll)side.scrollTop=detailScroll
 state=inventoryState()
 }
 render()
 return ()=>{
  if(tab===0&&!s.bag.length){
   const hint=panel.querySelector('.next-drop')
   if(hint&&hint.textContent!==dropHint())hint.textContent=dropHint()
  }
  if((tab!==0&&tab!==1&&tab!==5)||inventoryState()===state)return
  if(CSS.supports('selector(select:open)')&&panel.querySelector('select:open'))return
  if(sheet&&uid!==undefined&&!s.bag.some(g=>g.uid===uid)){sheet=false;notice='자동 합성 결과를 확인하세요.'}
  render(true,true)
 }
}
