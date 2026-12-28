import {AccountSave,services} from './cloud'
import {WAVE_SECONDS} from './run'
import {base,describe,hint,legacy} from './base'
import {initial,migrate,settle,heroes,skills,combos,colors,grades,Profile} from './meta'
import {portrait} from './render'
import unlocks from './data/unlocks.json'
import recipes from './data/evolutions.json'
import enemies from './data/enemies.json'
import {Game,items} from './game'
import './style.css'
const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const panel=$('section'),hud=$('#hud'),debug=$('aside')
const music=new Audio('/theme.wav');music.loop=true;music.volume=.23
let audio:AudioContext,muted=false,game:Game|null=null,speed=1,paused=false,keys=new Set<string>(),fps=0
function sound(f:number){
 if(muted||!audio||speed>2)return
 let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.45,t+.09)
 o.connect(v);v.connect(audio.destination);v.gain.value=.038;v.gain.exponentialRampToValueAtTime(.0001,t+.1);o.start();o.stop(t+.11)
}
let blocked=false
let loadedSave:string|null=null
let hero=0,stage=0
let account:AccountSave|null=null,accountBusy=false
const saveKey=()=>testing?'agTest':account?.key??'ag1'
function unlock(s:Profile){
 const result:string[]=[]
 for(const kind of ['characters','stages'] as const){
 for(const e of unlocks[kind])if(s.wins>=e.wins&&s.best>=WAVE_SECONDS*e.minute&&!s[kind].includes(e.name)){s[kind].push(e.name);result.push(e.name)}
 }
 return result
}
function read(key:string){
 try{
 const raw=localStorage.getItem(key)
 loadedSave=raw
 const s=migrate(raw)
 if(raw&&!JSON.parse(raw).version&&!localStorage.getItem(key+'.pre3'))localStorage.setItem(key+'.pre3',raw)
 blocked=false;unlock(s);return s
 }catch{blocked=true;alert('저장 형식 확인 필요 · 원본을 보호하기 위해 저장을 중단합니다.');return initial()}
}
let testing=false,save=read('ag1') as ReturnType<typeof initial>
function persist(){
 if(blocked)return
 const key=saveKey()
 try{
 if(localStorage.getItem(key)!==loadedSave){
 blocked=true
 alert('다른 탭에서 진행을 저장했습니다. 최신 저장을 불러오려면 새로고침하세요.')
 return
 }
 const next=JSON.stringify(save)
 localStorage.setItem(key,next)
 loadedSave=next
 if(account&&!testing){
 account.stage(save,account.pending?.base??account.revision)
 void account.flush().catch(()=>{})
 }
 }catch{alert('저장 공간을 확인하세요.')}
 }
const clock=(t:number)=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')
function button(label:string,action:()=>void,cls=''){
 const b=document.createElement('button');b.innerHTML=label;b.className=cls;b.onclick=()=>{sound(450);action()};return b
}
function show(html:string,...buttons:HTMLElement[]){
 panel.hidden=false;panel.className='';panel.innerHTML='<article>'+html+'</article>';panel.firstElementChild!.append(...buttons)
}
function accountTask(task:()=>Promise<void>){
 if(accountBusy)return
 accountBusy=true
 show('<h2>Google 계정 연결 중</h2><p>진행도를 확인하고 있습니다.</p>')
 void task().catch(error=>{
 accountMenu(error instanceof Error?error.message:'계정 연결을 다시 시도하세요.')
 }).finally(()=>{accountBusy=false})
}
function accountMenu(message=''){
 const actions:HTMLButtonElement[]=[]
 if(!account){
 actions.push(button('Google로 로그인',()=>accountTask(signIn),'primary'))
 }else{
 const current=account
 actions.push(button('동기화 확인',()=>accountTask(async()=>{
 if(current.pending){
 try{await current.flush()}catch(error){if(!current.conflict)throw error}
 }
 const remote=await current.read()
 if(current.conflict&&remote){
 const cloud=migrate(remote.payload)
 const local=migrate(current.pending?.payload??null)
 const description=(profile:Profile)=>'클리어 '+profile.wins+'회 · 골드 '+profile.gold+' · 대원 '+profile.characters.length+'명'
 show('<h2>저장 충돌</h2><p>클라우드 · '+description(cloud)+'<br>이 기기 · '+description(local)+'</p>',
 button('클라우드 진행도 사용',()=>{
 current.useRemote(remote);save=read(current.key);hero=stage=0;accountMenu('동기화 완료')
 }),
 button('이 기기 진행도로 교체',()=>{
 if(!confirm('이 계정의 클라우드 진행도를 이 기기의 진행도로 교체할까요?'))return
 accountTask(async()=>{current.stage(local,remote.revision);await current.flush();accountMenu('동기화 완료')})
 }),
 button('돌아가기',()=>accountMenu()))
 return
 }
 if(remote){current.useRemote(remote);save=read(current.key);hero=stage=0}
 accountMenu('동기화 완료')
 })))
 actions.push(button('로그아웃',()=>accountTask(async()=>{
 await current.logout()
 account=null;hero=stage=0;save=read('ag1')
 localStorage.removeItem('neonrush:resume')
 home()
 })))
 }
 show('<small>NEON RUSH</small><h2>계정과 진행도</h2><p></p>',...actions,button('메인 화면',home))
 const status=panel.querySelector('p')!
 status.textContent=message||(account
 ?(account.user.email??'Google 계정')+' · '+(account.conflict?'저장 충돌 · 동기화 확인을 선택하세요.':account.waiting||account.pending?'이 기기에 저장됨 · 동기화 대기':'클라우드 연결됨')
 :'게스트 진행도를 Google 계정에 연결하면 다른 기기에서 이어서 플레이할 수 있습니다.')
}
async function signIn(resume=false){
 const client=await services()
 await client.auth.authStateReady()
 const user=resume?client.auth.currentUser:await client.login()
 if(!user){localStorage.removeItem('neonrush:resume');home();return}
 const current=new AccountSave(client,user)
 let remote=await current.read()
 if(current.pending){
 try{await current.flush();remote=await current.read()}catch(error){if(!current.conflict)throw error}
 }
 const enter=()=>{
 account=current;hero=stage=0
 localStorage.setItem('neonrush:resume',user.uid)
 save=read(current.key)
 if(current.conflict&&current.pending){save=migrate(current.pending.payload);unlock(save)}
 home()
 }
 if(remote){
 if(!resume&&!current.conflict&&!blocked&&localStorage.getItem('ag1')&&!current.revision){
 const guest=migrate(localStorage.getItem('ag1'))
 const existing=migrate(remote.payload)
 const details=(profile:Profile)=>'클리어 '+profile.wins+'회 · 골드 '+profile.gold+' · 대원 '+profile.characters.length+'명'
 const previous=remote
 show('<h2>이어갈 진행도 선택</h2><p>Google 계정 · '+details(existing)+'<br>이 기기의 게스트 · '+details(guest)+'</p>',
 button('Google 계정 진행도 불러오기',()=>{current.useRemote(previous);enter()},'primary'),
 button('게스트 진행도로 계정 저장 교체',()=>{
 if(!confirm('Google 계정의 진행도를 게스트 진행도로 교체할까요? 기존 계정 저장은 이 기기에 백업합니다.'))return
 accountTask(async()=>{
 localStorage.setItem(current.key+':previous-cloud',previous.payload)
 current.stage(guest,previous.revision)
 await current.flush()
 const updated=await current.read()
 if(!updated)throw Error('계정 저장을 다시 불러와 주세요.')
 current.useRemote(updated);enter()
 })
 }),
 button('취소',()=>accountTask(async()=>{await current.logout();home()})))
 return
 }
 if(!current.conflict)current.useRemote(remote)
 enter()
 return
 }
 const create=async(profile:Profile)=>{
 current.stage(profile,0)
 await current.flush()
 const created=await current.read()
 if(!created)throw Error('계정 저장을 다시 불러와 주세요.')
 current.useRemote(created)
 enter()
 }
 if(!resume&&!blocked&&localStorage.getItem('ag1')){
 show('<h2>첫 계정 저장</h2><p>이 기기의 게스트 진행도를 가져올 수 있습니다.</p>',
 button('게스트 진행도 가져오기',()=>accountTask(()=>create(migrate(localStorage.getItem('ag1')))),'primary'),
 button('새 진행도로 시작',()=>accountTask(()=>create(initial()))),
 button('취소',()=>accountTask(async()=>{await current.logout();home()})))
 }else if(resume){
 localStorage.removeItem('neonrush:resume');home()
 }else{
 await create(initial())
 }
}
function home(){
 game=null;music.pause();debug.hidden=true;hud.innerHTML='';paused=false
 show('<small>◈　 NEON RUSH</small><h1>네온러시</h1><p>5분 생존 후 최종 보스전 · 제한 2분</p><div class="stats">최장 생존　'+clock(save.best)+'　　 <b>◆ '+save.gold+' G</b></div>',
 button('출격 준비　 →',ready,'primary'),button('기지 · 성장'+(save.bag.some(x=>x.fresh)?'　◆':save.free!==new Date().toDateString()?'　무료 보급':''),()=>base(save,hero,i=>hero=i,persist,home,save.bag.length?0:8)),button('영구 강화',shop),button('장비 · 적 도감',()=>book(0)),...(!testing?[button(account?'계정 · 진행도':'Google 계정 연결',()=>accountMenu())]:[]),button(testing?'일반 모드 복귀':'F2　 테스트 모드',toggleTest))
 panel.className='home';panel.insertAdjacentHTML('afterbegin','<div class="sky"><div class="sun"></div><div class="city"></div><div class="tower"></div></div>')
 $('.city').innerHTML=Array.from({length:55},(_,i)=>'<i style="height:'+(10+Math.sin(i*3.7)**2*60)+'%"></i>').join('')
 panel.insertAdjacentHTML('beforeend','<footer>SECTOR　07　 /　 '+(testing?'TEST SESSION':'POWER GRID OFFLINE')+'　　　　　　　　　 V. 03</footer>')
}
function toggleTest(){hero=stage=0;testing=!testing;save=read(saveKey());home()}
function ready(){
 const {characters,stages}=unlocks
 const cards=(kind:'characters'|'stages',idx:number)=>(kind==='characters'?heroes.map((d,i)=>({name:d.name,desc:legacy(i),wins:0,minute:0})):unlocks.stages).map((e,i)=>{
 const open=save[kind].includes(e.name)
 const lockText=kind==='characters'?hint(i):e.wins?'최종 보스 1회 처치':clock(e.minute*WAVE_SECONDS)+' 생존'
 const detail=kind==='characters'?items[heroes[i].weapon].name+'<br>'+e.desc:e.desc
 const b=button((kind==='characters'?'<img src="'+portrait(i)+'">':'')+'<small>'+(open?(i===idx?'◆ 선택됨':'◇ 선택 가능'):'▣ '+lockText)+'</small><h3>'+e.name+'</h3><em>'+detail+'</em>',()=>{if(kind==='characters')hero=i;else stage=i;ready()},idx===i?'selected':'')
 b.disabled=!open;return b
 })
 show('<small>03　 /　 DEPLOYMENT　 '+(testing?'TEST':'')+'</small><h2>출격 편성</h2><div id="heroes"></div><div id="maps"></div><p>WASD · 방향키 이동　 /　 자동 공격　 /　 금색 상자에서 진화</p>',button(testing?'테스트 시작':'전투 시작',start,'primary'),button('돌아가기',home))
 panel.className='deploy'
 $('#heroes').append(...cards('characters',hero));$('#maps').append(...cards('stages',stage))
}
function book(page:number){
 const rows=page===0?recipes.map((r,i)=>[items[i].name,items[i].desc,items[6+r.passive].name+' → '+r.name,r.desc]):page===1?items.slice(6).map(p=>[p.name,p.desc,'최대 Lv.'+p.max,recipes.find(r=>items[6+r.passive]===p)?.name+' 진화 조건']):enemies.map((e,i)=>[e.name,'HP '+e.hp+'　속도 '+e.speed,['근접 추격','해구에서 부채꼴 사격','근접 절단','중장갑 전위','직선 돌진','접촉 자폭','곡선 추적','후반 포위','엘리트 · 일반 상자','다중 사격 · 보스 상자','돌진 · 방사탄 · 파동'][i],''])
 show('<small>FIELD GUIDE　 /　 '+(page===0?'무기 Lv.5 + 패시브 + 1분 40초 이후 출현한 보스의 상자':'기본 수치')+'</small><h2>전투 도감</h2><nav></nav><div class="entries">'+rows.map(r=>'<div><b>'+r[0]+'</b><br>'+r[1]+'<br><strong>'+r[2]+'</strong><br>'+r[3]+'</div>').join('')+'</div>',button('돌아가기',home))
 panel.className='guide'
 $('nav').append(...['무기와 진화','패시브','적과 보스'].map((t,i)=>button(t,()=>book(i),i===page?'selected':'')))
}
function shop(){
 show('<small>WORKSHOP　 /　 ◆ '+save.gold+' G</small><h2>영구 강화</h2>',...['공격력 +5%','최대 체력 +15','골드 정산 +10%','이동 속도 +3%','수집 반경 +10%','피해 감소 +1'].map((s,i)=>{
 let n=save.up[i],cost=50*(n+1),b=button(s+'　 Lv.'+n+'　 /　'+(n===5?'MAX':cost+' G'),()=>{save.gold-=cost;save.up[i]++;persist();shop()});b.disabled=n>=5||save.gold<cost;return b
 }),button('돌아가기',home))
}
function start(){
 audio??=new AudioContext();audio.resume();music.currentTime=0;if(!muted&&!location.search.includes("bench"))music.play()
 game=new Game(save.up,sound,hero,stage,save);game.test=testing;paused=false;speed=1;panel.hidden=true;debug.hidden=!testing;tools();keys.clear()
}
function finish(g:Game){
 let amount=Math.floor(g.gold*(1+save.up[2]*.1+g.stage*.35+(g.circuit.v.gold||0)/100))
 save.gold+=amount;save.best=Math.max(save.best,g.t);if(g.won)save.wins++
 const opened=unlock(save)
 g.circuit.rank.forEach((n,i)=>{if(n&&!save.known.includes(i))save.known.push(i)})
 const drops=settle(save,g.t,g.elite,g.bossKills,g.won,g.hero,g.kills)
 persist()
 game=null;music.pause();hud.innerHTML='';debug.hidden=true
 show('<small>'+(testing?'TEST　 /　 ':'')+'MISSION REPORT</small><h2>'+(g.won?'발전소 재가동 성공':g.timedOut?'시간 초과 · 작전 실패':'작전 종료')+'</h2><p>'+clock(g.t)+'　 /　 Lv.'+g.lv+'　 /　 '+g.kills+' 처치</p><h3>◆ +'+amount+' G　 보유 '+save.gold+' G</h3><p>'+drops+'</p>'+(opened.length?'<p>해금 완료　'+opened.join(' · ')+'</p>':''),button('다시 출격',start,'primary'),button('메인 화면',home))
}
function pause(){
 if(!game||game.choices.length)return
 paused=!paused;panel.hidden=!paused
 if(paused){music.pause();show('<small>PAUSED</small><h2>일시 정지</h2><p>'+summary(game)+'</p>',button('계속하기',pause,'primary'),button('정산 후 종료',()=>finish(game!)))}
 else if(!muted&&!location.search.includes("bench"))music.play()
}
function summary(g:Game){return g.circuit.rank.map((n,i)=>n?skills[i].name+' '+n:'').filter(Boolean).join(' · ')+'<br>'+Array.from(g.circuit.evo,i=>combos[i].name).join(' · ')}
function choice(g:Game){
 if(g.choices[0]>=12){
 const c=g.circuit
 show('<small>LV. '+g.lv+'　 /　 CIRCUIT</small><h2>스킬 선택</h2>',...g.choices.map((x,j)=>{
 const i=x-12,d=skills[i],related=combos.filter(q=>q.a===i||q.b===i).map(q=>q.name+' ('+skills[q.a===i?q.b:q.a].name+')').join(' · ')
 return button('<strong style="color:'+colors[d.rarity]+'">'+(j+1)+'　'+d.name+'　'+grades[d.rarity]+'　'+(c.rank[i]+1)+'/'+d.max+(c.recommend(i)?'　추천':'')+'</strong><br>'+describe(i)+([3,5].includes(c.rank[i]+1)?' · 이펙트 강화':'')+'<br><em>'+related+'</em>',()=>{g.choose(x);panel.hidden=true})
 }))
 panel.className='skillpick'
 const a=panel.firstElementChild!
 if(c.rolls>0)a.append(button('새로고침　'+c.rolls,()=>{c.rolls--;g.choices=c.offers();choice(g)}))
 a.insertAdjacentHTML('beforeend','<p>'+summary(g)+'</p>')
 return
 }
 show('<small>LV. '+g.lv+'　 /　 '+(g.chest?'SUPPLY':'UPGRADE')+'</small><h2>'+(g.chest?'보물상자':'장비 선택')+'</h2>',...g.choices.map((id,j)=>{
 let item=items[id],n=g.levels[id]
 return button('<b>'+(j+1)+'　 '+(item?item.name:id===-1?'체력 +30':'골드 +'+(id===-2?15:id===-3?20:25))+'</b>'+(item?'　　 '+(n?'Lv.'+n+' → '+(n+1):'NEW')+'<br><em>'+item.desc+(id<6?'　·　'+items[6+recipes[id].passive].name+' 조합':'')+'</em>':''),()=>{g.choose(id);panel.hidden=true})
 }))
}
function tools(){
 let g=game;if(!g)return
 debug.innerHTML='<strong>TEST　 /　 F2 닫기</strong><br>'
 function add(s:string,fn:()=>void){debug.append(button(s,()=>{if(!panel.hidden)return;fn();tools()}))}
 for(let n of [1,2,5,10,30])add((speed===n?'●':'')+'×'+n,()=>speed=n)
 debug.append(document.createElement('br'))
 for(let n of [0,5,10,15,20,25,29,30])add(clock(n*WAVE_SECONDS),()=>g!.seek(n))
 debug.append(document.createElement('br'))
 add('무적 '+(g.god?'ON':'OFF'),()=>g!.god=!g!.god);add('자동 선택 '+(g.auto?'ON':'OFF'),()=>g!.auto=!g!.auto)
 add('자동 이동 '+(g.drive?'ON':'OFF'),()=>g!.drive=!g!.drive);add('레벨업',()=>g!.xp=g!.need);add('무기 MAX',()=>g!.levels.fill(5,0,6));add('증폭 회로',()=>g!.levels[6]=Math.max(1,g!.levels[6]))
 add('패시브 MAX',()=>g!.levels.fill(5,6));add('진화 상자',()=>g!.reward(10));add('보스',()=>g!.spawn(9));add('적 500',()=>{g!.enemies=[];g!.target=500})
 add('테스트 초기화',()=>{if(blocked||localStorage.getItem('agTest')!==loadedSave)return;localStorage.removeItem('agTest');loadedSave=null;save=initial();hero=stage=0;home()})
}
onkeydown=e=>{
 if(e.repeat)return;if(e.code.startsWith("Arrow"))e.preventDefault()
 keys.add(e.code)
 if(e.code==='F2'&&!accountBusy){e.preventDefault();if(!game)toggleTest();else if(testing)debug.hidden=!debug.hidden;else if(!game.choices.length&&confirm('현재 판을 종료하고 별도 테스트 저장으로 전환할까요?')){finish(game);toggleTest();start()}}
 if(e.code==='Escape')pause()
 if(e.code==='KeyM'){muted=!muted;music.muted=muted;if(!muted&&game&&!paused)music.play()}
 if(game?.choices.length&&Number(e.key)<=game.choices.length)panel.querySelectorAll('button')[Number(e.key)-1]?.click()
}
onkeyup=e=>{keys.delete(e.code)}
onblur=()=>{keys.clear();if(game&&!paused&&!testing)pause()}
const held=(a:string,b:string)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
let touch:{x:number,y:number}|null=null,tx=0,ty=0
const canvas=$('canvas')
canvas.onpointerdown=e=>{if(!game)return;canvas.setPointerCapture(e.pointerId);touch={x:e.clientX,y:e.clientY}}
canvas.onpointermove=e=>{if(touch){tx=e.clientX-touch.x;ty=e.clientY-touch.y}}
canvas.onlostpointercapture=()=>{touch=null;tx=ty=0}
const pauseButton=button('Ⅱ',pause,'pauseBtn');$('main').append(pauseButton)
let last=performance.now(),acc=0,count=0,stamp=last,prev=0
function frame(now:number){
 requestAnimationFrame(frame)
 let dt=Math.min(.15,(now-last)/1000);last=now
 if(now-stamp>=500){fps=Math.round(count*1000/(now-stamp));stamp=now;count=0}count++
 let g=game;pauseButton.hidden=!g||!panel.hidden;if(!g||paused||!panel.hidden)return
 acc+=dt*speed
 while(acc>=1/60){
 if(g.drive||g.target&&location.search.includes("bench"))g.tick(1/60,Math.cos(g.t),Math.sin(g.t));else if(touch&&Math.hypot(tx,ty)>5)g.tick(1/60,tx,ty);else g.tick(1/60,held('D','Right')-held('A','Left'),held('S','Down')-held('W','Up'));acc-=1/60
 if(g.won||g.hp<=0||g.timedOut){finish(g);return}
 if(g.choices.length){choice(g);acc=0;break}
 }
 if(g.target)g.wave();g.paint()
 if(now-prev<90)return;prev=now
 let boss=g.boss
 const slots=(a:number,b:number)=>g.levels.map((v,i)=>v&&i>=a&&i<b?'<span>'+(g.evolutions.has(i)?recipes[i].name.slice(0,2):items[i].name.slice(0,2))+' '+v+'</span>':'').filter(Boolean).concat(Array(6).fill('<span>·</span>')).slice(0,6).join('')
 hud.innerHTML='<progress max="'+g.need+'" value="'+g.xp+'"></progress><header>LV '+g.lv+'　 ♥ '+Math.ceil(g.hp)+'<div>'+slots(0,6)+'</div><div>'+slots(6,12)+'</div></header><center>'+clock(g.t)+(boss?'<br><small>'+enemies[boss.id].name+'　'+Math.ceil(boss.hp)+' HP</small>':'')+'</center><label>'+g.kills+' 처치　 <b>◆ '+g.gold+' G</b><br><small>ESC 일시정지　 M 음향 '+(muted?'OFF':'ON')+'</small></label><output>'+(testing?'TEST ×'+speed+'　 '+fps+' FPS　 적 '+g.enemies.length+'　 F2':'')+'</output><h3>'+(g.until>g.t?g.notice:'')+'</h3>'
}
home();requestAnimationFrame(frame)
if(location.protocol!=='file:'&&localStorage.getItem('neonrush:resume')&&!location.search.includes('bench')){
 accountTask(()=>signIn(true))
}
if(location.search.includes('bench')){
 Object.assign(window,{benchmark:(n:number,idle:boolean)=>{
 testing=true;save=initial();start();debug.hidden=true
 const g=game!;g.target=n;g.god=g.auto=true;g.idle=idle;g.levels.fill(5,0,6);g.levels.fill(5,6);g.evolutions=new Set([0,1,2,3,4,5])
 muted=true;music.pause()
 return g
 }})
}




