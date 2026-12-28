import {openDetail} from './presentation/dock'
import {autoEquip} from './domain/autoEquip'
import {traitText} from './domain/traits'
import {basePower,rules} from './domain/campaign'
import {ability} from './ability'
import {gearArt} from './gearArt'
import * as M from './meta'
import {dress,portrait} from './render'
import unlocks from './data/unlocks.json'
const {gear,grades,colors,slots,sets,fmt,heroes,skills,combos,craft,balance}=M
export const legacy=(i:number)=>unlocks.characters[i]?.desc||fmt(heroes[i].pass)
export const hint=(i:number)=>i===0?'기본 지급':i===1?'50초 생존':i===2?'최종 보스 처치':'다이아 '+balance.shardCost+'개'
const tone=(r:number,t:string)=>'<span style="color:'+colors[r]+'">'+t+'</span>'

export function describe(i:number,rank=0){
 const gain=M.skillGain(i,rank)
 if(i===26)return '부활 체력 '+(45+4*rank)+'% · '+(rank===4?2:1)+'회'
 return skills[i].desc+' · '+fmt({[skills[i].stat]:gain})
}
const builds=['민수 · 동네 빵집 + 양은냄비 · 맞받아치기','지우 · 새벽 냥이 + 쌍둥이체리 · 훌라대회','소미 · 여름 물놀이 + 비밀일기 · 꼬리잡기']
export function base(s:M.Profile,hero:number,select:(i:number)=>void,save:()=>void,exit:()=>void,tab=0,onTab?:(id:number)=>void){
 const panel=document.querySelector('section')!
 let uid:number|undefined=s.load.find(Boolean)||s.bag[0]?.uid,who=hero,filter=-1,rank=-1,order=0,notice='',preset=0,sheet=false
 const tabs=['장비','조립','대원','유물','특성','도감','스킬','진화','보급']
 function render(keep=true){
 onTab?.(tab)
 const scroll=keep?panel.querySelector('.catalog')?.scrollTop||0:0
 panel.hidden=false;panel.className=tab===0?'base gear-screen':'base'
 panel.innerHTML='<article><div class="top"><strong>◈　기지  /  '+tabs[tab]+'</strong><b>'+s.gold+' G　 다이아 '+s.alloy+'　 레드다이아 '+s.core+'</b></div><nav></nav><div class="columns"><div class="catalog"></div><div class="detail"></div></div><div class="note"></div></article>'
 const el=(name:string)=>panel.querySelector<HTMLElement>(name)!
 const list=el('.catalog'),side=el('.detail')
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
 tabs.forEach((n,i)=>{
 if(i===3||i===0||tab===0)return
 const locked=i===1&&!s.bag.length||i===4&&!s.runs&&!s.best
 btn(n+(locked?' ◇':''),()=>{if(locked)return i===4?'첫 작전을 정산하면 특성이 열립니다.':'보급 탭에서 무료 상자를 먼저 받아 주세요.';tab=i;return ''},el('nav'),false,i===tab)
 })
 btn('복귀 ×',()=>{exit();return 'exit'},el('nav'))
 el('.note').textContent=notice||'전투와 보급에서 장비와 다이아를 얻습니다. 장착·잠금·프리셋 장비는 재료로 사용되지 않습니다.'
 const counts=M.setsOn(s)
 const gearName=(g:M.Gear)=>tone(g.rank,gear[g.id].name)+'　'+grades[g.rank]+' +'+g.lv
 const spareBySlot=new Map<number,number>()
 for(const g of s.bag)if(g.id<48&&M.spare(s,g)){
  const key=g.rank*slots.length+gear[g.id].slot
  spareBySlot.set(key,(spareBySlot.get(key)||0)+1)
 }
 const forge=(g:M.Gear)=>g.rank<6&&M.spare(s,g)&&s.core>=rules.cores[g.rank]&&(spareBySlot.get(g.rank*slots.length+gear[g.id].slot)||0)+Number(g.id>=48)>=rules.fusion[g.rank]
 if(tab===0){
 dress(s)
 if(uid!==undefined&&!s.bag.some(x=>x.uid===uid))uid=s.bag[0]?.uid
 const v=M.calc(s,hero),power=(a:M.Stats)=>basePower(s.run,a,s.up)
 el('.note').textContent=notice||'빈 칸으로 부위 필터 · 장비를 눌러 비교'
 const bar=document.createElement('div');bar.className='gear-bar'
 el('.columns').before(bar)
 bar.innerHTML='<b>'+heroes[hero].name+'<br>기본 전투력 '+power(v)+'</b>'
 btn('세트 · 편성',()=>{uid=undefined;sheet=true},bar)
 btn('전체 보기',()=>{filter=rank=-1;sheet=false},bar)
 const tile=(g:M.Gear)=>'<div class="gear-pic" style="--grade:'+colors[g.rank]+'">'+gearArt(g.id)+'<small>+'+g.lv+'</small></div>'
 {
 const outfit=text('',list);outfit.className='outfit';bar.before(outfit)
 const avatar=btn('<img alt="" src="'+portrait(hero)+'"><b>'+heroes[hero].name+'</b><small>대원 변경</small>',()=>{
 const dialog=document.createElement('dialog')
 dialog.className='swap-hero'
 dialog.innerHTML='<h3>출격 대원 선택</h3><p>장착한 장비는 모든 대원이 공유합니다.</p>'
 heroes.forEach((h,i)=>{
 const pick=document.createElement('button')
 pick.innerHTML='<img src="'+portrait(i)+'" alt="">'+h.name+' · '+(s.characters.includes(h.name)?legacy(i):hint(i))
 pick.disabled=!s.characters.includes(h.name)
 pick.onclick=()=>{hero=who=i;select(i);dialog.close();render()}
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
 const controls=text('',list);controls.className='filters'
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
 if(!inv.length)text('조건에 맞는 장비가 없어요. 기지 보급에서 무료 상자를 받아 보세요.',list)
 }
 const tools=document.createElement('div');tools.className='bag-tools'
 el('.columns').after(tools)
 btn('일괄 합성',()=>{const n=M.bulk(structuredClone(s));if(!n)return '합성할 장비가 부족해요';if(confirm('일반~희귀 여분 장비를 '+n+'회 합성할까요?'))return M.bulk(s)+'회 합성 완료'},tools)
 btn('자동 장착',()=>{const gain=autoEquip(s,hero);return gain?'전투력 +'+gain:'전투력이 오르는 교체가 없어요'},tools).className='primary'
 btn('정렬',()=>{order=(order+1)%4;return ['신규순','등급순','강화순','세트순'][order]},tools)
 side.hidden=!sheet
 if(sheet){
 const cover=document.createElement('div')
 cover.className='gear-cover'
 cover.onclick=()=>{sheet=false;render()}
 side.before(cover)
 for(const child of panel.querySelectorAll<HTMLElement>('article > :not(.columns),.catalog'))child.inert=true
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
 const title=text(gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' 세트 · '+(worn?'장착 중':previous?'교체 대상 '+gear[previous.id].name:'빈 슬롯')+'<br>'+fmt(M.itemStats(g))+'<br><strong>'+(worn?'해제':'장착')+' 시 전투력 '+power(v)+' → '+power(next)+' <b class="'+(change<0?'loss':'gain')+'">'+(change>0?'+':'')+change+'</b></strong>')
 title.className='gear-summary'
 const row=text('');row.className='gear-actions'
 btn('상세 정보',()=>{
 const dialog=document.createElement('dialog')
 dialog.innerHTML=gearArt(g.id)+'<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' · '+d.source+'<p>기본 '+fmt(d.base)+'<br>고유 '+fmt(d.pass)+'<br>희귀 또는 +5　'+fmt(d.extra)+'<br>전설부터 고유 효과 ×1.5 · 초월 파동</p>'
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 },row)
 btn(worn?'해제':'장착',()=>{s.load=after.load;g.fresh=false;sheet=false;return d.name+(worn?' 해제 완료':' 장착 완료')},row).className='primary'
 btn(g.lock?'잠금 해제':'잠금',()=>{g.lock=!g.lock},row)
 btn('분해',()=>{if(confirm('강화분을 반환하고 '+d.name+'을 분해할까요?')){M.consume(s,[g],-2);uid=s.bag[0]?.uid}},row,!M.spare(s,g))
 text('<b>능력치 변화</b>　'+(fmt(delta)||'변화 없음'))
 let max=g.lv
 while(max<cap&&s.gold>=M.price(max+1).gold-M.price(g.lv).gold&&s.alloy>=M.price(max+1).alloy-M.price(g.lv).alloy)max++
 const info=(n:number)=>{let a=M.price(n),b=M.price(g.lv);return (a.gold-b.gold)+' G · 다이아 '+(a.alloy-b.alloy)}
 text('강화 한도 +'+cap+' · +5 또는 희귀부터 '+fmt(d.extra)+'<br>전설 고유 효과 ×1.5 · 초월 시 충격파')
 for(const n of [...new Set([Math.min(cap,g.lv+1),Math.min(cap,g.lv+5),max])])if(n>g.lv)btn('+'+n+(n===max?' 최대':'')+'　'+info(n)+'<br>'+fmt(M.itemStats({...g,lv:n})),()=>M.upgrade(s,g,n),side,n>max)
 btn('초기화 · '+M.price(g.lv).gold+' G / 다이아 '+M.price(g.lv).alloy+' 반환',()=>M.upgrade(s,g,0),side,!g.lv)
 const mat=M.materials(s,g)
 if(g.rank<6)btn('합성 → '+grades[g.rank+1]+(' · 동일 부위 '+rules.fusion[g.rank]+'개 / 레드다이아 '+rules.cores[g.rank]),()=>{if(confirm(mat.map(x=>gear[x.id].name+' #'+x.uid).join(' + ')+' → '+d.name+' '+grades[g.rank+1]+' (강화 비용 반환)')){if(!M.consume(s,mat))return false;uid=s.next-1}},side,!mat.length)
 }
 text('<h3>세트 공명</h3>'+sets.map((q,i)=>q.name+' '+counts[i]+'　'+q.bonus.map((x,j)=>tone(counts[i]>=(j+1)*2?1:0,(j+1)*2+' · '+fmt(x))).join(' / ')).join('<br>')+'<br>2종 이상 2세트 혼합 시 가속 +4% · 치명 +3%')
 const r=text('');dropdown(['편성 A','편성 B','편성 C'],preset,i=>preset=i,r)
 btn('저장',()=>{s.presets[preset]=s.load.slice();return '프리셋 저장 완료'},r)
 btn('적용',()=>{s.load=s.presets[preset].slice()},r,!s.presets[preset].length)
 btn('비우기',()=>{s.presets[preset]=[]},r)
 }
 if(tab===1){
 text('<h3>특수 제작</h3>부품 2개와 레드다이아 2개를 소비합니다. 높은 쪽 등급을 계승하며 최소 희귀입니다. 강화 비용은 반환됩니다.',list)
 craft.forEach((r,i)=>{
 const a=M.parts(s,i),d=gear[r.out]
 btn(gearArt(d.id)+'<b>'+d.name+'</b>　'+r.input.map((id,j)=>tone(a[j]?1:0,gear[id].name)).join(' + ')+'<br>'+fmt(d.pass),()=>{if(confirm(a.map(x=>gear[x!.id].name+' #'+x!.uid).join(' + ')+' → '+grades[Math.max(2,...a.map(x=>x!.rank))]+' '+d.name))return M.consume(s,a as M.Gear[],i)},list,a.some(x=>!x)||s.core<2)
 })
 const temp=structuredClone(s),n=M.bulk(temp)
 text('<h3>일괄 합성</h3>장비는 최고 기본 전투력 기준 · 서바이벌에서만 0.1% 확률로 한 등급 위 장비 획득<br>기준 장비와 같은 부위 일반 3 / 고급 3 / 희귀 4개 → 상위 1개. 영웅부터는 장비 상세에서 수동 확인합니다.<br>예상 '+n+'회 · '+s.bag.length+' → '+temp.bag.length+'개')
 btn('일괄 합성',()=>M.bulk(s)+'회 합성 완료',side,!n)
 btn('보급 시 자동 합성 '+(s.autoFuse?'ON':'OFF'),()=>{s.autoFuse=!s.autoFuse})
 text('<h3>영웅 이상</h3>영웅 5 / 전설 6 / 신화 8개와 레드다이아 2 / 5 / 15개를 사용합니다. 조립 장비는 재료에서 제외됩니다. 기준 장비의 종류를 유지합니다.')
 }
 if(tab===2){
 heroes.forEach((d,i)=>btn('<img src="'+portrait(i)+'">'+d.name+'　'+(s.characters.includes(d.name)?'★'+s.crew[i].star+' Lv.'+s.crew[i].lv:hint(i)),()=>{who=i},list,false,i===who))
 const d=heroes[who],c=s.crew[who],own=s.characters.includes(d.name)
 text('<h3>'+d.name+'　★'+c.star+'　Lv.'+c.lv+'</h3>'+d.story+'<br>'+traitText[who]+'<br>'+legacy(who)+'<br>자동 기술 · '+d.skill+'　주기 '+(6-.28*c.star).toFixed(2)+'초<br>체력 '+d.hp+' · 성장 시 체력 +1 / 공격 +0.65%<br>Lv.5 치명 +3% · Lv.10 전원 공격 +1% · Lv.15 회피 +3%<br>4성 차폐 · 5성 후광 · 각성 '+c.awake+'/2 '+fmt(d.awake)+'<br>전원 보너스 +'+s.crew.slice(0,heroes.length).filter(x=>x.lv>=10).length+'%')
 text('승성에 다이아를 사용합니다.')
 btn('출격 대원 선택',()=>{select(who);hero=who;return d.name+' 선택 완료'},side,!own)
 btn('Lv.'+c.lv+' → '+Math.min(20,c.lv+1)+' · '+15*c.lv+' G / 다이아 '+2*c.lv,()=>M.train(s,who,'lv'),side,!own||c.lv>=20)
 btn(own?'승성 · 다이아 '+3*c.star:hint(who)+' 해금',()=>M.train(s,who,'star'),side,own?c.star===7:who<3)
 btn(c.awake===2?'최종 각성 완료':'각성 · Lv.'+10*(1+c.awake)+' / '+(4+3*c.awake)+'성 · 250 G / 다이아 20 / 레드다이아 3',()=>M.train(s,who,'awake'),side,!own||c.awake===2)
 }
 if(tab===4){
 M.talents.forEach((d,i)=>btn(d.branch+'　'+(i%2?'└ ':'')+fmt({[d.stat]:d.value})+'　'+s.tree[i]+'/'+d.max+'　'+(s.tree[i]+1)*100+' G',()=>M.talent(s,i),list,s.tree[i]>=d.max||!!(i%2&&!s.tree[i-1])))
 text('<h3>특성 배분</h3>각 계열의 첫 항목을 한 번 이상 강화하면 다음 항목이 열립니다. 대기 화면의 영구 강화는 초기화 대상에서 제외됩니다.<br>투자액 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G')
 btn('전체 반환 및 재배분',()=>{if(confirm('특성 투자 골드를 모두 반환할까요?'))M.talent(s,-1)})
 }
 if(tab===5){
 text('<h3>장비 기록 '+s.seen.length+'/'+gear.length+'</h3>',list)
 gear.forEach(d=>text(gearArt(d.id)+tone(s.seen.includes(d.id)?1:0,d.name)+' · '+slots[d.slot]+' / '+sets[d.set].name+' / '+d.source+'<br>'+fmt(d.base)+' · '+fmt(d.pass)+' · 희귀 '+fmt(d.extra),list))
 text('<h3>수집률</h3>'+[['장비',s.seen.length,58],['대원',s.characters.length,heroes.length],['유물',s.vault.filter(r=>r.lv).length,30],['스킬',s.known.length,40]].map(([n,a,b])=>n+'　'+Math.floor(+a*100/+b)+'%').join('<br>')+'<h3>추천 조합</h3>'+builds.join('<br>'))
 }
 if(tab===6||tab===7){
 skills.forEach((d,i)=>text(ability(i+12)+tone(d.rarity,d.name)+' · '+grades[d.rarity]+' · 최대 '+d.max+'　'+describe(i)+(d.requires>=0?' · 선행 '+skills[d.requires].name:'')+(d.exclude>=0?' · 배타 '+skills[d.exclude].name:'')+(s.known.includes(i)?' ✓':''),list))
 text('<h3>진화 회로</h3>첫 스킬 최대 + 두 번째 1단계부터 자동 진화')
 combos.forEach(c=>text(ability(c.a+12)+ability(c.b+12)+'<b>'+c.name+'</b>　'+skills[c.a].name+' MAX + '+skills[c.b].name+'<br>'+c.effect))
 if(tab===7){el('.columns').style.gridTemplateColumns='2fr 3fr';side.style.order='-1';el('.columns').style.gridTemplateColumns='3fr 2fr'}
 }
 if(tab===8){
 text('<h3>일일 기지 보급</h3>무료 상자 3개 · 추가 레드다이아 2 / 다이아 6',list)
 btn('무료 상자 받기',()=>M.freeBox(s),list,s.free===new Date().toDateString())
 text('<h3>작전 보상</h3>누적 '+Math.floor(s.seconds/60)+'분 · '+s.runs+'회 정산<br>30초마다 1개 · 누적 15분마다 1개 · 250처치마다 1개 (최대 10개)<br>엘리트 1개 · 보스 2개 · 승리 4개<br>상자마다 장비와 다이아를 받고, 확률에 따라 레드다이아도 얻습니다.',list)
 text('<h3>업적 · 정산 시 자동 지급</h3>'+['한 판 100처치','한 판 5,000처치','2분 생존','서버 방어망 파괴'].map((x,i)=>(s.ach.includes(i)?'◆ ':'◇ ')+x).join('<br>')+'<br>각 보급 3개 · 레드다이아 1개')
 }
 list.scrollTop=scroll
 }
 render()
}
