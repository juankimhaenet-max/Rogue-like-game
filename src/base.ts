import * as M from './meta'
import {portrait} from './render'
import unlocks from './data/unlocks.json'
const {gear,grades,colors,slots,sets,fmt,heroes,relics,skills,combos,craft,balance}=M
export const legacy=(i:number)=>unlocks.characters[i]?.desc||fmt(heroes[i].pass)
export const hint=(i:number)=>i===0?'기본 지급':i===1?'50초 생존':i===2?'최종 보스 처치':'조각 '+balance.shardCost+'개'
const tone=(r:number,t:string)=>'<span style="color:'+colors[r]+'">'+t+'</span>'
const skillText=['공격력 증가','무기 대기시간 감소','치명타 확률 증가','치명타 배율 상승','즉시 체력과 상한 증가','기동력 증가','받는 피해 감소','피격 무효 확률 증가','4회 적중마다 추가 피해','5회 적중마다 재타격','탄 관통과 무기 위력 증가','가까운 적을 중심으로 연쇄 방전','3회 적중마다 범위 피해','가장 가까운 적을 추적 사격','공격 반경 증가','5회 적중마다 폭발','화상을 최대 4번 중첩','3회 적중 시 일반 적 빙결','4회 적중마다 방전','3초 동안 독 피해','2초 동안 출혈','3초간 받는 피해 증가','적중 시 체력 흡수','매초 체력 회복','주기적으로 보호막 생성','피격 직후 무적 연장','치명상 시 부활','20처치마다 회복','피격 시 주변 반격','공격 드론 출격','호위 드론이 피해 경감','의료 드론이 체력 회복','드론 사격에 화상 부여','회전 칼날이 근접 적 타격','체력 35% 미만에서 공격과 속도 증가','8처치마다 가속','치명타 두 번마다 주변 타격','화상 3중첩 시 폭발','12초마다 3초간 출력 증폭','8처치마다 무기 재사용 단축']
export const describe=(i:number)=>skillText[i]+' · '+fmt({[skills[i].stat]:skills[i].amount})
const builds=['하린 · 적열 + 잔화석 → 홍련파','루메 · 설야 + 반사경 → 극야폭풍','시온 · 매복 + 송신탑 → 섬멸선','테오 · 수혈 + 수액관 → 혈액방벽','모아 · 군체 + 도선 → 번개정령','라온 · 성벽 + 철심 → 반격장','노크 · 설야 + 기록판 → 추격전류','세라 · 매복 + 복제판 → 궤도절단']
export function base(s:M.Profile,hero:number,select:(i:number)=>void,save:()=>void,exit:()=>void,tab=0){
 const panel=document.querySelector('section')!
 let uid=s.bag[0]?.uid,who=hero,rel=0,filter=-1,rank=-1,order=0,notice='',preset=0
 const tabs=['장비','조립','대원','유물','특성','도감','스킬','진화','보급']
 function render(keep=true){
 const scroll=keep?panel.querySelector('.catalog')?.scrollTop||0:0
 panel.hidden=false;panel.className='base'
 panel.innerHTML='<article><div class="top"><strong>◈　기지  /  '+tabs[tab]+'</strong><b>'+s.gold+' G　 합금 '+s.alloy+'　 코어 '+s.core+'　 범용 조각 '+s.wild+'</b></div><nav></nav><div class="columns"><div class="catalog"></div><div class="detail"></div></div><div class="note"></div></article>'
 const el=(name:string)=>panel.querySelector<HTMLElement>(name)!
 const list=el('.catalog'),side=el('.detail')
 const text=(t:string,parent=side)=>{const p=document.createElement('div');p.innerHTML=t;parent.append(p);return p}
 const btn=(label:string,fn:()=>unknown,where:HTMLElement=side,disabled=false,on=false)=>{
 const b=document.createElement('button');b.innerHTML=label;b.disabled=disabled;if(on)b.className='selected'
 b.onclick=()=>{notice='';const a=fn();if(a==='exit')return
 if(typeof a==='string')notice=a
 if(a===false)notice='재료 또는 해금 조건을 확인하세요.'
 save();render(where!==el('nav'))}
 where.append(b);return b}
 function dropdown(names:string[],value:number,change:(i:number)=>void,where:HTMLElement){
 const e=document.createElement('select');names.forEach(n=>e.add(new Option(n)));e.selectedIndex=value;e.onchange=()=>{change(e.selectedIndex);render(false)};where.append(e)
 }
 tabs.forEach((n,i)=>{
 const locked=i===1&&!s.bag.length||i===3&&!s.vault.some(x=>x.frag||x.lv)||i===4&&!s.runs&&!s.best
 btn(n+(locked?' ◇':''),()=>{if(locked)return i===4?'첫 작전을 정산하면 특성이 열립니다.':'보급 탭에서 무료 상자를 먼저 받아 주세요.';tab=i;return ''},el('nav'),false,i===tab)
 })
 btn('복귀 ×',()=>{exit();return 'exit'},el('nav'))
 el('.note').textContent=notice||'전투와 보급에서 장비와 조각을 얻습니다. 장착·잠금·프리셋 장비는 재료로 사용되지 않습니다.'
 const counts=M.setsOn(s)
 const gearName=(g:M.Gear)=>tone(g.rank,gear[g.id].icon+' '+gear[g.id].name)+'　'+grades[g.rank]+' +'+g.lv
 const forge=(g:M.Gear)=>M.spare(s,g)&&M.materials(s,g).length>0
 if(tab===0){
 if(!s.bag.some(x=>x.uid===uid))uid=s.bag[0]?.uid
 const v=M.calc(s,hero),power=(a:M.Stats)=>Math.round(Object.values(a).reduce((n,x)=>n+x*5,0)+s.up.reduce((n,x)=>n+x*15,0))
 text('<img src="'+portrait(hero)+'">'+heroes[hero].name+'　<b>전투력 '+power(v)+'</b><br>'+fmt(v),list)
 const outfit=text('',list);outfit.className='outfit'
 s.load.forEach((u,i)=>{const g=s.bag.find(x=>x.uid===u);btn(g?gearName(g):slots[i]+'　—',()=>{if(g){uid=u;g.fresh=false}else filter=i},outfit,false,!!u&&uid===u)})
 const controls=text('',list)
 dropdown(['전체 부위',...slots],filter+1,i=>filter=i-1,controls)
 dropdown(['전체 등급',...grades],rank+1,i=>rank=i-1,controls)
 dropdown(['신규순','등급순','강화순','세트순'],order,i=>order=i,controls)
 const inv=s.bag.filter(g=>(filter<0||gear[g.id].slot===filter)&&(rank<0||rank===g.rank)).sort((a,b)=>[b.uid-a.uid,b.rank-a.rank,b.lv-a.lv,gear[a.id].set-gear[b.id].set][order])
 for(const g of inv)btn(gearName(g)+(g.fresh?'　NEW':'')+(g.lock?'　잠금':'')+(s.load.includes(g.uid)?'　장착':'')+(forge(g)?'　합성':'')+(g.lv<balance.gearCaps[g.rank]&&s.gold>=10*(g.lv+1)&&s.alloy>g.lv?'　↑':''),()=>{uid=g.uid;g.fresh=false},list,false,g.uid===uid)
 if(!inv.length)text('표시할 장비가 없습니다. 보급 탭에서 무료 상자를 받아 보세요.',list)
 const g=s.bag.find(x=>x.uid===uid)
 if(g){
 const d=gear[g.id],worn=s.load[d.slot]===g.uid,slot=d.slot,cap=balance.gearCaps[g.rank],after={...s,load:s.load.slice()}
 after.load[slot]=worn?0:g.uid
 const next=M.calc(after,hero),delta=M.add({...next},v,-1)
 text('<h3>'+gearName(g)+'</h3>'+d.source+' · '+slots[slot]+' · #'+g.uid+'<br>'+fmt(M.itemStats(g))+'<br><strong>'+(worn?'해제':'교체')+' 시 '+power(v)+' → '+power(next)+'</strong><br>'+fmt(delta))
 const row=text('')
 btn('상세 정보',()=>{
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<h3>'+gearName(g)+'</h3>'+slots[slot]+' · '+sets[d.set].name+' · '+d.source+'<p>기본 '+fmt(d.base)+'<br>고유 '+fmt(d.pass)+'<br>희귀 또는 +5　'+fmt(d.extra)+'<br>전설부터 고유 효과 ×1.5 · 초월 파동</p>'
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);dialog.showModal()
 },row)
 btn(worn?'해제':'장착',()=>{s.load=after.load;g.fresh=false},row)
 btn(g.lock?'잠금 해제':'잠금',()=>{g.lock=!g.lock},row)
 btn('분해',()=>{if(confirm('강화분을 반환하고 '+d.name+'을 분해할까요?')){M.consume(s,[g],-2);uid=s.bag[0]?.uid}},row,!M.spare(s,g))
 let max=g.lv
 while(max<cap&&s.gold>=M.price(max+1).gold-M.price(g.lv).gold&&s.alloy>=M.price(max+1).alloy-M.price(g.lv).alloy)max++
 const info=(n:number)=>{let a=M.price(n),b=M.price(g.lv);return (a.gold-b.gold)+' G · 합금 '+(a.alloy-b.alloy)}
 text('강화 한도 +'+cap+' · +5 또는 희귀부터 '+fmt(d.extra)+'<br>전설 고유 효과 ×1.5 · 초월 시 충격파')
 for(const n of [...new Set([Math.min(cap,g.lv+1),Math.min(cap,g.lv+5),max])])if(n>g.lv)btn('+'+n+(n===max?' 최대':'')+'　'+info(n)+'<br>'+fmt(M.itemStats({...g,lv:n})),()=>M.upgrade(s,g,n),side,n>max)
 btn('초기화 · '+M.price(g.lv).gold+' G / 합금 '+M.price(g.lv).alloy+' 반환',()=>M.upgrade(s,g,0),side,!g.lv)
 const mat=M.materials(s,g)
 if(g.rank<6)btn('합성 → '+grades[g.rank+1]+(g.rank>=4?' · 동급 같은 부위 2개 + 코어 '+(g.rank-2):' · 동일 장비 3개'),()=>{if(confirm(mat.map(x=>gear[x.id].name+' #'+x.uid).join(' + ')+' → '+d.name+' '+grades[g.rank+1]+' (강화 비용 반환)')){if(!M.consume(s,mat))return false;uid=s.next-1}},side,!mat.length)
 }
 text('<h3>세트 공명</h3>'+sets.map((q,i)=>q.name+' '+counts[i]+'　'+q.bonus.map((x,j)=>tone(counts[i]>=(j+1)*2?1:0,(j+1)*2+' · '+fmt(x))).join(' / ')).join('<br>')+'<br>2종 이상 2세트 혼합 시 가속 +4% · 치명 +3%')
 const r=text('');dropdown(['편성 A','편성 B','편성 C'],preset,i=>preset=i,r)
 btn('저장',()=>{s.presets[preset]=s.load.slice();return '프리셋 저장 완료'},r)
 btn('적용',()=>{s.load=s.presets[preset].slice()},r,!s.presets[preset].length)
 btn('비우기',()=>{s.presets[preset]=[]},r)
 }
 if(tab===1){
 text('<h3>특수 제작</h3>부품 2개와 코어 2개를 소비합니다. 높은 쪽 등급을 계승하며 최소 희귀입니다. 강화 비용은 반환됩니다.',list)
 craft.forEach((r,i)=>{
 const a=M.parts(s,i),d=gear[r.out]
 btn('<b>'+d.name+'</b>　'+r.input.map((id,j)=>tone(a[j]?1:0,gear[id].name)).join(' + ')+'<br>'+fmt(d.pass),()=>{if(confirm(a.map(x=>gear[x!.id].name+' #'+x!.uid).join(' + ')+' → '+grades[Math.max(2,...a.map(x=>x!.rank))]+' '+d.name))return M.consume(s,a as M.Gear[],i)},list,a.some(x=>!x)||s.core<2)
 })
 const temp=structuredClone(s),n=M.bulk(temp)
 text('<h3>일괄 합성</h3>일반~희귀 각각 3개 → 상위 1개. 영웅부터는 장비 상세에서 수동 확인합니다.<br>예상 '+n+'회 · '+s.bag.length+' → '+temp.bag.length+'개')
 btn('일괄 합성',()=>M.bulk(s)+'회 합성 완료',side,!n)
 btn('보급 시 자동 합성 '+(s.autoFuse?'ON':'OFF'),()=>{s.autoFuse=!s.autoFuse})
 text('<h3>영웅 이상</h3>영웅 3개 → 전설. 전설과 신화는 동급·동일 부위 2개와 코어 2개 / 3개를 사용합니다. 기준 장비의 종류를 유지합니다.')
 }
 if(tab===2){
 heroes.forEach((d,i)=>btn('<img src="'+portrait(i)+'">'+d.name+'　'+(s.characters.includes(d.name)?'★'+s.crew[i].star+' Lv.'+s.crew[i].lv:hint(i))+'　조각 '+s.crew[i].frag,()=>{who=i},list,false,i===who))
 const d=heroes[who],c=s.crew[who],own=s.characters.includes(d.name)
 text('<h3>'+d.name+'　★'+c.star+'　Lv.'+c.lv+'</h3>'+d.story+'<br>'+legacy(who)+'<br>자동 기술 · '+d.skill+'　주기 '+(6-.28*c.star).toFixed(2)+'초<br>체력 '+d.hp+' · 성장 시 체력 +1 / 공격 +0.65%<br>Lv.5 치명 +3% · Lv.10 전원 공격 +1% · Lv.15 회피 +3%<br>4성 차폐 · 5성 후광 · 각성 '+c.awake+'/2 '+fmt(d.awake)+'<br>전원 보너스 +'+s.crew.filter(x=>x.lv>=10).length+'%')
 text('개인 조각 '+c.frag+' · 부족분은 범용 조각으로 보충합니다.')
 btn('출격 대원 선택',()=>{select(who);hero=who;return d.name+' 선택 완료'},side,!own)
 btn('Lv.'+c.lv+' → '+Math.min(20,c.lv+1)+' · '+15*c.lv+' G / 합금 '+2*c.lv,()=>M.train(s,who,'lv'),side,!own||c.lv>=20)
 btn(own?'승성 · 조각 '+3*c.star:hint(who)+' 해금',()=>M.train(s,who,'star'),side,own?c.star===7:who<3)
 btn(c.awake===2?'최종 각성 완료':'각성 · Lv.'+10*(1+c.awake)+' / '+(4+3*c.awake)+'성 · 250 G / 합금 20 / 코어 3',()=>M.train(s,who,'awake'),side,!own||c.awake===2)
 }
 if(tab===3){
 text('<h3>장착 '+s.active.length+'/3　'+s.active.map(i=>relics[i].name).join(' · ')+'</h3>전투 보급으로 조각 획득 · 같은 묶음 두 개 장착 시 속성 +12% / 가속 +3%',list)
 relics.forEach((d,i)=>{const r=s.vault[i];btn(tone([0,2,3,4,5][d.grade],d.name)+'　'+(r.lv?'Lv.'+r.lv+'　★'+r.rank:'미완성')+'　조각 '+r.frag+(s.active.includes(i)?'　장착':'')+(r.frag>=3&&!r.lv?'　NEW':''),()=>{rel=i},list,false,rel===i)})
 const d=relics[rel],r=s.vault[rel],start=Math.floor(rel/3)*3
 text('<h3>'+d.name+' · '+grades[[0,2,3,4,5][d.grade]]+'</h3>보유 · '+fmt(M.add({},d.own,.4+.1*Math.max(1,r.lv)+.15*r.rank))+'<br>장착 · '+fmt(M.add({},d.equip,1+.1*Math.max(0,r.lv-1)+.2*r.rank))+'<br>강화마다 보유 +10%p · 장착 +10%p<br>승급마다 보유 +15%p · 장착 +20%p')
 btn(r.lv?'강화 · '+30*r.lv+' G / 합금 '+4*r.lv:'복원 · 조각 3개',()=>M.relic(s,rel,'lv'),side,r.lv===5)
 btn(s.active.includes(rel)?'해제':'장착',()=>M.relic(s,rel,'equip'),side,!r.lv)
 btn('승급 · 50 G / 조각 4 / 코어 1',()=>M.relic(s,rel,'rank'),side,!r.lv||r.rank>=4)
 text('<h3>기록군 '+(start/3+1)+'</h3>'+relics.slice(start,start+3).map(d=>tone(s.vault[d.id].lv?1:0,d.name)).join(' · ')+'<br>완성 시 체력 +2 · 공격 +0.5%')
 }
 if(tab===4){
 M.talents.forEach((d,i)=>btn(d.branch+'　'+(i%2?'└ ':'')+fmt({[d.stat]:d.value})+'　'+s.tree[i]+'/'+d.max+'　'+(s.tree[i]+1)*100+' G',()=>M.talent(s,i),list,s.tree[i]>=d.max||!!(i%2&&!s.tree[i-1])))
 text('<h3>특성 배분</h3>각 계열의 첫 항목을 한 번 이상 강화하면 다음 항목이 열립니다. 영구 강화 상점의 연구는 초기화 대상에서 제외됩니다.<br>투자액 '+s.tree.reduce((a,n)=>a+50*n*(n+1),0)+' G')
 btn('전체 반환 및 재배분',()=>{if(confirm('특성 투자 골드를 모두 반환할까요?'))M.talent(s,-1)})
 }
 if(tab===5){
 text('<h3>장비 기록 '+s.seen.length+'/'+gear.length+'</h3>',list)
 gear.forEach(d=>text(tone(s.seen.includes(d.id)?1:0,d.icon+' '+d.name)+' · '+slots[d.slot]+' / '+sets[d.set].name+' / '+d.source+'<br>'+fmt(d.base)+' · '+fmt(d.pass)+' · 희귀 '+fmt(d.extra),list))
 text('<h3>수집률</h3>'+[['장비',s.seen.length,58],['대원',s.characters.length,8],['유물',s.vault.filter(r=>r.lv).length,30],['스킬',s.known.length,40]].map(([n,a,b])=>n+'　'+Math.floor(+a*100/+b)+'%').join('<br>')+'<h3>추천 조합</h3>'+builds.join('<br>'))
 }
 if(tab===6||tab===7){
 skills.forEach((d,i)=>text(tone(d.rarity,d.name)+' · '+grades[d.rarity]+' · 최대 '+d.max+'　'+describe(i)+(d.requires>=0?' · 선행 '+skills[d.requires].name:'')+(d.exclude>=0?' · 배타 '+skills[d.exclude].name:'')+(s.known.includes(i)?' ✓':''),list))
 text('<h3>진화 회로</h3>첫 스킬 최대 + 두 번째 1단계부터 자동 진화')
 combos.forEach(c=>text('<b>'+c.name+'</b>　'+skills[c.a].name+' MAX + '+skills[c.b].name+'<br>'+c.effect))
 if(tab===7){el('.columns').style.gridTemplateColumns='2fr 3fr';side.style.order='-1';el('.columns').style.gridTemplateColumns='3fr 2fr'}
 }
 if(tab===8){
 text('<h3>일일 기지 보급</h3>무료 상자 3개 · 추가 코어 2 / 범용 조각 3 / 여명핵 조각 3',list)
 btn('무료 상자 받기',()=>M.freeBox(s),list,s.free===new Date().toDateString())
 text('<h3>작전 보상</h3>누적 '+Math.floor(s.seconds/60)+'분 · '+s.runs+'회 정산<br>30초마다 1개 · 누적 15분마다 1개<br>엘리트 1개 · 보스 2개 · 승리 4개<br>한 상자에는 장비, 합금, 대원과 유물 조각이 들어 있습니다. 중복 대원은 조각으로 변환됩니다.',list)
 text('<h3>업적 · 정산 시 자동 지급</h3>'+['한 판 100처치','한 판 5,000처치','2분 생존','재가동 성공'].map((x,i)=>(s.ach.includes(i)?'◆ ':'◇ ')+x).join('<br>')+'<br>각 보급 3개 · 코어 1개')
 }
 list.scrollTop=scroll
 }
 render()
}
