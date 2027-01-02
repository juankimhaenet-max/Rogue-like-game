import {linkShop,rewardTransaction} from './application/growth'
import {dayKey} from './domain/growth'
import {Practice,finishPractice,practiceCard} from './application/practice'
import {practiceChoice,practiceSummary,updatePractice} from './presentation/practice'
import {frameReady} from './domain/identity'
import {avatar,playerCard} from './presentation/playerCard'
import {weeklyRoom,weeklyPause,weeklyResult} from './presentation/weekly'
import {enterWeekly,finishWeekly} from './application/weekly'
import {routePanel} from './presentation/evolutionGrid'
import {goalStrip,targetCard,bindPins,draftRecipe} from './presentation/evolution'
import {offerCut,showWeakened} from './presentation/firstCut'
import {availableCount} from './domain/discovery'
import {nextSkill,evolutionLibrary,gearLibrary,skillLibrary,skillNote} from './presentation/library'
import {betaStore,storefront,type Visit} from './presentation/betaStore'
import {lobbyDots} from './presentation/actionDots'
import {claimable,redeem} from './application/betaShop'
import {bossInterval,sector} from './domain/campaign'
import {bonus,recommendedTraining,statCap,training,trainingPlan} from './domain/training'
import {supplyRoom} from './presentation/supplyRoom'
import {presentAway} from './presentation/awayReward'
import {lobbyTraining} from './presentation/lobbyTraining'
import './presentation/lobbyTraining.css'
import {paintLane} from './presentation/lane'
import {canForge,canLevel,unlockedCount} from './domain/pilotGrowth'
import {moveArt,lockIcon} from './presentation/autoArt'
import {encounter,refreshEquipment} from './domain/encounter'
import {nextStep,showStep} from './presentation/nextStep'
import {encode,capacityHint,cloudLimit,byteSize} from './infrastructure/profileCodec'
import {city,details,update,syncLaunch} from './presentation/story'
import {clock,updateHud,sortieHeader,weaponChange,weaponStep} from './presentation/sortieHud'
import {targetName,perCut} from './domain/outage'
import {launchMessage,cutSummary} from './presentation/powerUI'
import {readiness} from './presentation/bossReadiness'
import {settlement} from './presentation/settlement'
import {battleBook} from './presentation/battleBook'
import {practice} from './presentation/bossPractice'
import {feedbackSlot} from './domain/bossSkills'
import {advance,resume,type Away} from './application/expedition'
import {showReceipt} from './presentation/recovery'
import {checkpointDue,rememberRun} from './application/interrupted'
import {checkpoint,recoverRun,settleSortie} from './application/sortie'
import {readLocal,commitLocal,protectEconomy} from './infrastructure/local'
import {ability,kitIcon} from './ability'
import {commonFor,commonIndex} from './domain/sharedSkills'
import {fieldSkills,skillOffset,weapon,isWeapon,familyName,skillFamily,allCombos,routeKey,branches} from './domain/arsenal'
import {AccountSave,services} from './cloud'
import {WAVE_SECONDS,pendingLevels} from './run'
import {base,baseView,describe} from './base'
import {crewDialog} from './presentation/crewSheet'
import {skillRanks} from './domain/ranks'
import {skillFrame,newBadge,rankedIcon} from './presentation/skillBadges'
import {rating,initial,migrate,heroes,colors,gear,Profile} from './meta'
import {dress,portrait} from './render'
import {crewGates,joinedPilot,nextRecruit} from './domain/crewAccess'
import {Game,items} from './game'
import {splash,welcome,loginError} from './presentation/welcome'
export {Game}
export {app} from './render'
import './style.css'
import './arcade.css'
import {vault} from './vault'
import {drawHub,type DrawVisit} from './presentation/drawHub'
import type {DrawTab} from './domain/summons'
import {summon} from './application/summon'
import {drawRelics} from './application/relicDraw'
import {icon} from './lobby'
const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const panel=$('section'),hud=$('#hud'),debug=$('aside')
import {celebrate,chosenCard,spot} from './presentation/feedback'
import {mountConcert,openConcert,concertShelf,bindReader} from './presentation/concertBook'
import {mountScenes} from './presentation/sceneMotion'
import {installTapFeedback} from './presentation/tap'
import {rewardMoment,prizePulse,aquaSky} from './presentation/celebrations'
import {firstCutHighlight,streetHighlights,settlementHighlights,weeklyHighlights} from './presentation/highlights'
import {cue,gameSound as sound,installSound,soundRoom,pauseMusic,quietMusic,resultSound} from './presentation/audio'
import {motionControl} from './presentation/motion'
import {dialogueControl,mountDialogue} from './presentation/dialogue'
import {bindLoot} from './presentation/lootReview'
import {ranking} from './presentation/ranking'
import {leagueClient,type LeagueClient,type Ticket} from './infrastructure/league'
import {leagueGame,leagueTick} from './application/league'
import {notice,verified} from './presentation/league'
import {metric} from './presentation/weekly'
import {displayOptions} from './presentation/readability'
import {setSound,soundPanel,titleSwitch,pauseSwitch} from './presentation/preferences'
import {gameTime,syncGameTime,localBuild} from './infrastructure/gameTime'
let game:Game|null=null,speed=1,paused=false,keys=new Set<string>(),fps=0
let bossMusic=false
installSound(location.search.includes('bench'),()=>game?speed:1)
let blocked=false,largeWarning=''
let loadedSave:string|null=null
let hero=0
let account:AccountSave|null=null,accountBusy=false
const saveKey=()=>testing?'agTest':account?.key??'ag1'
function read(key:string){
 try{
 const raw=readLocal(key)
 loadedSave=raw
 const s=migrate(raw)
 if(raw)try{
  const old=JSON.parse(raw)
  if(!old.growth)protectEconomy(key,raw)
  if((old.version||0)<4&&!localStorage.getItem(key+'.pre4'))localStorage.setItem(key+'.pre4',raw)
  if(!old.version&&!localStorage.getItem(key+'.pre3'))localStorage.setItem(key+'.pre3',raw)
 }catch{
  blocked=true
  alert('기존 진행도는 그대로입니다. 백업 공간이 부족해 저장을 일시 중단했어요. 기기 공간을 확보한 뒤 다시 열어 주세요.')
  return s
 }
 blocked=false;return s
 }catch{blocked=true;alert('저장 형식 확인 필요 · 원본을 보호하기 위해 저장을 중단합니다.');return initial()}
}
// A benchmark never opens a live account or touches either local save slot.
const benchMode=location.search.includes('bench')
let testing=benchMode,save:Profile=benchMode?initial():read('ag1')
function backupRun(g:Game,force=false){
 if(testing||blocked||account?.conflict||location.search.includes('bench')||g!==game||!g.manual||g.practice)return
 if(!checkpointDue(save,g,force))return
 if(rememberRun(save,g)){
  checkpoint(save,g)
  save.run.last=Math.max(save.run.last,gameTime())
  persist()
 }
}
// Only the current account may retry. Keep the newest snapshot on the device
// when the network disappears, including at the end of a difficulty.
let trainingFlush=0,retryTimer=0,retryDelay=2000
function uploadPending(owner=account){
 if(!owner||owner!==account||blocked||testing||owner.conflict||!owner.waiting||!navigator.onLine)return
 window.clearTimeout(retryTimer)
 void owner.flush().then(()=>{
  if(owner===account)retryDelay=2000
 },()=>{
  if(owner!==account||owner.conflict||blocked||testing||document.hidden||!owner.waiting)return
  window.clearTimeout(retryTimer)
  retryTimer=window.setTimeout(()=>uploadPending(owner),retryDelay)
  retryDelay=Math.min(30000,retryDelay*2)
 })
}
window.addEventListener('online',()=>{
 uploadPending()
 if(!localBuild&&!document.hidden)syncResume()
})
function persist(){return commitProfile(false)}
function commitProfile(series:boolean){
 if(benchMode)return true
 let committed=false
 if(blocked)return false
 const key=saveKey()
 try{
 rating(save)
 const next=encode(save)
 if(!commitLocal(key,loadedSave,next)){
 blocked=true
 alert('다른 탭에서 진행을 저장했습니다. 최신 저장을 불러오려면 새로고침하세요.')
 return
 }
 loadedSave=next
 committed=true
 const bytes=byteSize(next),hint=capacityHint(bytes)
 if(hint&&hint!==largeWarning&&!testing){
  largeWarning=hint
  if(account&&bytes>cloudLimit)alert(hint)
  else announce(hint)
 }else if(!hint)largeWarning=''
 if(account&&!testing&&!save.growth.lab&&bytes<=cloudLimit){
  account.stagePayload(next)
  const owner=account
  window.clearTimeout(trainingFlush)
  // An accelerated press still journals every purchase. Coalesce its uploads.
  if(series)trainingFlush=window.setTimeout(()=>uploadPending(owner),450)
  else uploadPending(owner)
 }
 }catch{alert('저장 공간을 확인하세요.')}
 return committed
 }
function button(label:string,action:(()=>void)|null,cls=''){
 const b=document.createElement('button');b.innerHTML=label;b.className=cls
 if(action)b.onclick=()=>action()
 else b.disabled=true
 return b
}
function show(html:string,...buttons:HTMLElement[]){
 releaseTouch()
 delete panel.dataset.dock
 delete panel.dataset.room
 panel.hidden=false;panel.className='';panel.innerHTML='<article>'+html+'</article>';panel.firstElementChild!.append(...buttons)
}
function accountSheet(html:string,...actions:HTMLElement[]){
 show(html,...actions)
 panel.className='account-sheet'
 panel.querySelector('p')?.setAttribute('role','status')
}
function accountTask(task:()=>Promise<void>){
 if(accountBusy)return
 accountBusy=true
 accountSheet('<h2>Google 계정 연결 중</h2><p>진행도를 확인하고 있습니다.</p>')
 void task().catch(error=>{
 accountMenu(error instanceof Error?error.message:'계정 연결을 다시 시도하세요.')
 }).finally(()=>{accountBusy=false})
}
function entry(message=''){
 soundRoom('title')
 welcome(panel,!!loadedSave,()=>entryLogin(false),()=>{
  if(accountBusy)return
  // Read again in case another tab made progress while the title was open.
  save=read('ag1')
  if(!loadedSave&&!blocked){
   save.run.last=gameTime()
   if(!persist()){entry('브라우저 저장 공간을 확인해 주세요.');return}
  }
  localStorage.removeItem('neonrush:resume')
  home()
 },message)
 titleSwitch(panel)
}
function entryLogin(resume:boolean){
 if(accountBusy)return
 const attempt=new AbortController()
 accountBusy=true
 splash(panel,resume?'진행도 불러오는 중':'Google 계정 연결 중',()=>{
  attempt.abort();accountBusy=false;entry()
 })
 void signIn(resume,attempt.signal).catch(error=>{
  if(!attempt.signal.aborted)entry(loginError(error))
 }).finally(()=>{if(!attempt.signal.aborted)accountBusy=false})
}
function accountMenu(message=''){
 const actions:HTMLButtonElement[]=[]
 if(!account){entry(message);return}
 const current=account
 actions.push(button('동기화 확인',()=>accountTask(async()=>{
 if(current.localOnly){accountMenu('기기에만 저장됐어요. 가방에서 여분 장비를 정리하면 다시 동기화해요.');return}
 if(current.pending){
 try{await current.flush()}catch(error){if(!current.conflict)throw error}
 }
 const remote=await current.read()
 if(current.conflict&&remote){
 const cloud=migrate(remote.payload)
 const local=migrate(current.pending?.payload??null)
 const description=(profile:Profile)=>'최고 구역 '+profile.run.best+' · 클리어 '+profile.wins+'회 · 골드 '+profile.gold+' · 대원 '+profile.characters.length+'명'
 accountSheet('<h2>저장 충돌</h2><p><b>클라우드</b>'+description(cloud)+'<b>이 기기</b>'+description(local)+'</p>',
 button('클라우드 진행도 사용',()=>{
 current.useRemote(remote);save=read(current.key);hero=0;accountMenu('동기화 완료')
 }),
 button('이 기기 진행도로 교체',()=>{
 if(!confirm('이 계정의 클라우드 진행도를 이 기기의 진행도로 교체할까요?'))return
 accountTask(async()=>{current.stage(local,remote.revision);await current.flush();accountMenu('동기화 완료')})
 }),
 button('돌아가기',()=>accountMenu()))
 return
 }
 if(remote){current.useRemote(remote);save=read(current.key);hero=0}
 accountMenu('동기화 완료')
 })))
 actions.push(button('로그아웃',()=>accountTask(async()=>{
 await current.logout()
 account=null;linkShop(false);hero=0;save=read('ag1')
 localStorage.removeItem('neonrush:resume')
 if(loadedSave)home();else entry()
 })))
 accountSheet('<h2>계정과 진행도</h2><p></p>',...actions,button('로비',home))
 if(!current.conflict)menu(-1)
 const status=panel.querySelector('p')!
 if(current.localOnly){status.textContent=message||'기기 전용 저장 중 · 여분 장비를 정리하세요.';return}
 status.textContent=message||(current.user.email??'Google 계정')+' · '+(current.conflict?'저장 충돌 · 동기화 확인을 선택하세요.':current.waiting||current.pending?'이 기기에 저장됨 · 동기화 대기':'클라우드 연결됨')
}
async function signIn(resume:boolean,signal:AbortSignal){
 const client=await services()
 await client.auth.authStateReady()
 if(signal.aborted)return
 const user=resume?client.auth.currentUser:await client.login()
 if(signal.aborted)return
 if(!user||resume&&user.uid!==localStorage.getItem('neonrush:resume')){
  localStorage.removeItem('neonrush:resume')
  entry('Google 계정에 다시 로그인해 주세요.');return
 }
 const current=new AccountSave(client,user)
 let remote=await current.read()
 if(signal.aborted)return
 if(current.pending){
 try{await current.flush();remote=await current.read()}catch(error){if(!current.conflict)throw error}
 }
 if(signal.aborted)return
 const enter=()=>{
 if(signal.aborted)return
 account=current;linkShop(true);hero=0
 localStorage.setItem('neonrush:resume',user.uid)
 save=read(current.key)
 if(current.conflict&&current.pending&&!current.localOnly){save=migrate(current.pending.payload)}
 home()
 }
 if(current.localOnly){enter();accountMenu('가방이 커서 최신 진행도는 이 기기에만 있어요. 장비를 정리하면 동기화를 다시 시도해요.');return}
 if(remote){
 if(!resume&&!current.conflict&&!blocked&&localStorage.getItem('ag1')&&!migrate(localStorage.getItem('ag1')).growth.lab&&!current.revision){
 const guest=migrate(localStorage.getItem('ag1'))
 const existing=migrate(remote.payload)
 const details=(profile:Profile)=>'최고 구역 '+profile.run.best+' · 클리어 '+profile.wins+'회 · 골드 '+profile.gold+' · 대원 '+profile.characters.length+'명'
 const previous=remote
 accountSheet('<h2>이어갈 진행도 선택</h2><p><b>Google 계정</b>'+details(existing)+'<b>이 기기의 게스트</b>'+details(guest)+'</p>',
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
 if(signal.aborted)return
 const created=await current.read()
 if(signal.aborted)return
 if(!created)throw Error('계정 저장을 다시 불러와 주세요.')
 current.useRemote(created)
 enter()
 }
 if(!resume&&!blocked&&localStorage.getItem('ag1')&&!migrate(localStorage.getItem('ag1')).growth.lab){
 accountSheet('<h2>첫 계정 저장</h2><p>이 기기의 게스트 진행도를 가져올 수 있습니다.</p>',
 button('게스트 진행도 가져오기',()=>accountTask(()=>create(migrate(localStorage.getItem('ag1')))),'primary'),
 button('새 진행도로 시작',()=>accountTask(()=>create(initial()))),
 button('취소',()=>accountTask(async()=>{await current.logout();home()})))
 }else if(resume){
 localStorage.removeItem('neonrush:resume');entry('계정 저장을 찾지 못했어요. 다시 로그인해 주세요.')
 }else{
 await create(initial())
 }
}
let attached:Profile|undefined,elapsedIdle=0,autosave=0,banner='',until=0
function announce(message:string){
 if(message){banner=message;until=performance.now()+4000}
}
const awayReceipts=new WeakMap<Profile,Away>()
function displayAway(){
 const receipt=awayReceipts.get(save)
 if(!receipt||document.hidden||panel.hidden||!panel.classList.contains('home')||document.querySelector('dialog[open]'))return
 awayReceipts.delete(save)
 const owner=save
 presentAway(panel,receipt,()=>{if(owner===save&&panel.classList.contains('home'))openBase(0)})
}
let resuming:Profile|undefined,retryClock=performance.now()+30000
function syncResume(){
 if(localBuild){if(!game&&attached===save)restoreIdle();return}
 const owner=save
 resuming=owner
 void syncGameTime().then(()=>{
  if(resuming!==owner)return
  resuming=undefined
  if(!game&&!document.hidden&&owner===save&&attached===owner)restoreIdle()
 })
}
function restoreIdle(){
 if(testing||blocked||account?.conflict)return
 const now=gameTime()
 if(!now){announce('서버 연결 후 방치 보상을 정산해요.');return}
 const msg=resume(save,now,receipt=>awayReceipts.set(save,receipt))
 if(msg){persist();displayAway()}
}
let updateDebut:(()=>void)|undefined
let updateDialogue:ReturnType<typeof mountDialogue>|undefined
const arrivals=new WeakMap<Profile,{pilot:number,until:number}>()
function showRecruit(){
 const arrival=arrivals.get(save)
 if(!arrival||arrival.until)return
 arrival.until=performance.now()+30000
 const h=arrival.pilot,person=heroes[h]
 rewardMoment({area:'street',key:'recruit',title:person.name+' 합류!',tone:person.color,size:2,
  detail:crewGates[h].stage+' · Lv.'+save.crew[h].lv,art:'<img alt="" src="'+portrait(h)+'">'})
}
function idle(dt:number,now:number){
 const lobby=panel.classList.contains('home')
 if(resuming===save||blocked||account?.conflict||accountBusy||document.hidden||panel.hidden||attached!==save||
    (!lobby&&!panel.classList.contains('rush-panel'))||panel.inert||document.querySelector('dialog[open]:not(.cache-dialog)'))return
 elapsedIdle+=dt
 // Keep the fractional step. Resetting after a 16 ms frame pair would draw at 31 Hz.
 const ticks=Math.floor(elapsedIdle*60+1e-8)
 if(ticks<1)return
 const delta=ticks/60
 elapsedIdle=Math.max(0,elapsedIdle-delta)
 // A clock lookup at startup may have failed. Retry online at a bounded
 // frequency even when a connection error never caused an online event.
 if(!localBuild&&!gameTime()&&navigator.onLine&&now>=retryClock){
  retryClock=now+60000
  const owner=save
  void syncGameTime().then(ok=>{if(ok&&!game&&owner===save&&attached===owner&&!document.hidden)restoreIdle()})
 }
 const oldBest=save.run.best,oldXP=save.run.xp,oldGold=save.gold,oldRed=save.core
 // The simulation releases a cleared encounter before the award is drawn.
 const boss=lobby&&(save.run.cleared+1)%bossInterval===0?encounter(save):undefined
 let ended=false
 const oldCount=save.characters.length,nextItem=save.next,message=advance(save,delta,()=>{ended=true})
 if(!testing){
  const clock=gameTime()
  if(clock)save.run.last=Math.max(save.run.last,clock)
  else save.growth.freezeMs+=Math.ceil(delta*1000)
 }
 const refresh=ended||message||Math.floor((autosave+delta)*5)!==Math.floor(autosave*5)
 autosave+=delta
 // Snapshot all rewards before a menu redraw can start the next encounter.
 // Keep the periodic checkpoint for long rounds and the end of a difficulty.
 if(ended||save.next>nextItem||autosave>=30){persist();autosave=0}
 const finisher=boss?.g.circuit.relics.executions&&save.run.cleared===boss.stage.n?boss.g.circuit.relics.latest?.id:undefined
 const pilot=joinedPilot(save,oldCount)
 if(pilot>0)arrivals.set(save,{pilot,until:0})
 if(lobby&&pilot>0)showRecruit()
 else if(lobby&&(save.run.best>oldBest||oldXP!==save.run.xp||save.next!==nextItem))streetHighlights(save,oldBest,oldXP,oldGold,oldRed,nextItem,finisher)
 announce(finisher!==undefined?'L 유물 · 보스 처형!　'+message:message)
 if(lobby){if(awayReceipts.has(save))displayAway();paintLane(panel,save);updateDialogue?.(delta)}
 if(refresh){
  const tasks=goals(save)
  if(lobby){update(panel,save,now<until?banner:'');syncStrip();syncTraining();updateDebut?.()
   if(!save.cutGuide)offerCut(save,persist,()=>start(true))
  }
  else {syncPage?.(tasks);syncWallet(panel,save)}
  if(lobby)syncDots?.(tasks.some(t=>t.ready))
  dock.querySelector('[data-menu="4"]')?.classList.toggle('claim',canForge(save)||canLevel(save))
  dock.querySelector('[data-menu="7"]')?.classList.toggle('claim',save.relicTickets>0)
 }
}
import {menuHeader,syncWallet,warmMenuArt} from './presentation/menuHeader'
import {lobbyIcon,railIcon,upgradeIcon,walletGem} from './presentation/lobbyArt'
import {lobbyReturn} from './presentation/rushGlyphs'
import {menuTrail,returnArrow} from './presentation/menuReturn'
let syncDots:ReturnType<typeof lobbyDots>|undefined
const dock=document.createElement('nav')
dock.className='town-dock'
dock.setAttribute('aria-label','게임 메뉴')
const trail=menuTrail(panel,home)
const returnKey=button('',()=>{
 if(returnKey.classList.contains('menu-return'))return trail.previous()
 document.querySelectorAll<HTMLDialogElement>('.menu-detail[open]').forEach(d=>d.close())
 panel.inert=false
 home()
},'lobby-back')
function syncReturn(primary:boolean){
 if(returnKey.classList.contains('menu-return')===primary&&returnKey.firstChild)return
 returnKey.classList.toggle('menu-return',primary)
 returnKey.innerHTML=primary?returnArrow:lobbyReturn
 returnKey.title=primary?'이전 화면으로 돌아가기':'자동전투 로비로 돌아가기'
 returnKey.setAttribute('aria-label',primary?'뒤로가기':'로비')
 returnKey.setAttribute('aria-description',returnKey.title)
}
panel.parentElement!.append(dock,returnKey)
mountScenes(panel)
installTapFeedback()
panel.addEventListener('click',e=>{
 const target=e.target as Element
 const offer=target.closest<HTMLElement>('[data-recharge]')?.dataset.recharge
 if(offer)openShop({tab:'currency',offer,fromDraw:panel.querySelector<HTMLElement>('[data-draw-tab]')?.dataset.drawTab as DrawTab|undefined})
 else if(target.closest('.gear-stock'))openWallet()
})
panel.addEventListener('keydown',e=>{
 const target=e.target as HTMLElement
 if((e.key===' '||e.key==='Enter')&&target.matches('[data-recharge],.gear-stock .stock-heading')){
  e.preventDefault();if(!e.repeat)target.click()
 }
})
import './presentation/mobileFlow.css'
import './presentation/mobilePanels.css'
import {wallet} from './presentation/wallet'
import {trainingGoal,type Goal} from './domain/shopPlan'
import {goals} from './domain/goals'
import {claimGoals} from './application/claimGoals'
import {achievements} from './presentation/achievements'
import './presentation/goals.css'
let syncPage:((tasks:ReturnType<typeof goals>)=>void)|undefined
function saveBuild(){
 const saved=!!persist()
 if(saved)refreshEquipment(save)
 return saved
}
function openWallet(g?:Goal){
 wallet(save,g,way=>{
  document.querySelector<HTMLDialogElement>('dialog.smithy[open]')?.close()
  if(way==='goals')openGoals(g)
  else if(way==='battle')start()
  else if(way==='gear')openBase(0)
  else openShop({tab:way,goal:g})
 })
}
function returnToGoal(g:Goal){
 trail.clear()
 if(g.screen==='skills')return openSkills()
 if(g.screen==='talents')return openBase(4,g.row)
 if(g.screen==='gear')return openBase(0,g.item,undefined,true)
 home()
 const list=panel.querySelector<HTMLElement>('.training')!
 const id=g.row??0
 if(list.classList.contains('is-tactics')!==(id>=6))list.querySelector<HTMLButtonElement>('.tactic-page')?.click()
 const row=list.querySelector<HTMLElement>('[data-stat="'+id+'"]')
 if(!row)return
 const box=list.getBoundingClientRect()
 const y=(row.getBoundingClientRect().top-box.top)*list.offsetWidth/box.width
 list.scrollTop+=y-list.querySelector('.training-modes')!.clientHeight-5
 row.classList.add('returned')
 const target=row.querySelector<HTMLElement>('button:enabled')
 target?.focus({preventScroll:true})
}
function openGoals(g?:Goal,report?:()=>void){
 trail.enter('goals',()=>openGoals(g,report),report??(g?()=>returnToGoal(g):undefined))
 syncPage=achievements(panel,save,ids=>{
  if(blocked||accountBusy||account?.conflict)return '저장 상태를 먼저 확인하세요.'
  const before=structuredClone(save)
  const message=claimGoals(save,ids)
  if(!persist()){
   Object.assign(save,before)
   return '저장할 수 없어 보상을 지급하지 않았어요.'
  }
  menu(1)
  return message
 },way=>way==='home'?home():start(),g,returnToGoal,report)
 menu(1)
}
function openBase(tab:number,item?:number,report?:()=>void,showTuning=false,origin?:()=>void){
 // Keep the bag layout for a currency round trip, but read the live profile on return.
 const view=baseView()
 const show=()=>{
  dress(save)
  syncPage=base(save,hero,i=>{
   save.run.pilot=hero=i
  },saveBuild,start,{tab,view,onTab:t=>menu(t===4?4:2),skillsHome:shared=>openSkills(undefined,shared?-1:undefined),ask:openWallet,resume:item,report,showTuning,draw:drawCrew})
 }
 trail.enter(tab===4?'talents':'gear',show,report??origin)
 show()
}
let challenge:{client:LeagueClient;entry:Ticket}|undefined
function openRanking(focus=false){
 const current=testing?undefined:account
 if(!blocked&&!account?.conflict&&autosave>0&&persist())autosave=0
 const client=current?leagueClient(current):undefined
 syncPage=ranking(panel,save,current,testing,()=>entryLogin(false),{focus,client,start:entry=>{
  if(!client||account!==current||accountBusy||testing||blocked||current?.conflict)return
  challenge={client,entry}
  start(false,leagueGame(entry.week,sound))
 }})
 menu(-1,()=>openRanking(focus))
}
function openWeekly(pilot=save.run.pilot,tier=save.weekly.access){
 syncPage=weeklyRoom(panel,save,(h,t)=>{
  const run=enterWeekly(save,h,t,sound)
  if(run)start(false,run)
 },()=>openBase(0,undefined,undefined,false,()=>openWeekly(pilot,tier)),pilot,tier)
 menu(-1,()=>openWeekly(pilot,tier))
}
function openShop(visit:Visit={}){
 let resume={...visit,offer:undefined}
 const editor=()=>{home();panel.querySelector<HTMLButtonElement>('.face')!.click()}
 const origin=visit.report??(visit.goal?()=>returnToGoal(visit.goal!):visit.frame?editor:undefined)
 trail.enter('store',()=>openShop(resume),origin)
 syncPage=betaStore(panel,save,(id,slot,quantity)=>{
  if(blocked||accountBusy||account?.conflict)return
  return rewardTransaction(save,()=>!!persist(),()=>redeem(save,id,undefined,slot,quantity))
 },(h,mode)=>{
  if(blocked||accountBusy||account?.conflict||!frameReady(save,h+1))return false
  const before=structuredClone(save.identity)
  if(mode==='both')save.identity.frame=h+1
  save.identity.effects[h]=mode==='both'||!save.identity.effects[h]
  if(persist())return true
  save.identity=before
  return false
 },{...visit,commit:()=>!blocked&&!accountBusy&&!account?.conflict&&!!persist(),draw:()=>{resume={...resume,tab:'tickets'};openDraw()},back:returnToGoal,editor,
   wallet:()=>openWallet(),exit:()=>trail.previous()})
 menu(6)
}
function openSkills(origin?:()=>void,focus?:number){
 trail.enter('skills',()=>openSkills(undefined,focus),origin)
 dress(save)
 syncPage=skillRoom(panel,save,saveBuild,openBase,()=>{
  crewDialog(save,hero,i=>{
   save.run.pilot=hero=i
   saveBuild();openSkills()
  },hero,drawCrew)
 },openWallet,shared=>openDraw(undefined,shared?'shared':'skill'),focus,id=>{focus=id})
 menu(4)
}
function openVault(){
 trail.enter('vault',openVault)
 syncPage=undefined
 vault(panel,save,()=>openDraw())
 menu(5)
}
function drawCrew(){openDraw(undefined,'crew')}
function openDraw(origin?:()=>void,tab:DrawTab='relic'){
 const visit:DrawVisit={tab}
 const ready=()=>!blocked&&!accountBusy&&!account?.conflict
 const show=()=>{
  dress(save)
  syncPage=drawHub(panel,save,visit,{
   shop:k=>openShop(k==='relic'?{tab:'tickets'}:{tab:'currency',offer:'cash-red',fromDraw:k}),
   collection:(k,id)=>{
    if(k==='relic')return openVault()
    if(k==='skill')return openSkills()
    if(k==='shared')return openSkills(undefined,id??-1)
    if(k==='gear')return openBase(0,id)
    crewDialog(save,hero,i=>{save.run.pilot=hero=i;saveBuild()},id??hero)
   },
   relic:n=>ready()?drawRelics(save,n,saveBuild):undefined,
   persist,
   roll:(k,n)=>ready()?summon(save,k,n,saveBuild):undefined
  })
  menu(7)
 }
 trail.enter('draw',show,origin)
 show()
}
function menu(active:number,returnFromShop?:()=>void){
 soundRoom('lobby')
 const lobby=active===3
 if(!lobby){updateDialogue=undefined;updateDebut=undefined}
 // IDs also drive reward dots and screen state. Keep them independent of position.
 const entries=[
  [1,'업적',openGoals],[2,'장비',()=>openBase(0)],[4,'스킬',openSkills],
  [3,'전투',start],
  [5,'유물',openVault],[7,'뽑기',openDraw],[6,'상점',openShop]
 ] as const
 panel.dataset.dock=String(active)
 const primary=!lobby&&entries.some(([id])=>id===active)
 panel.toggleAttribute('data-primary',primary)
 if(!primary){
  trail.clear()
  if(returnFromShop)trail.enter('secondary',returnFromShop)
 }
 if(!lobby)syncReturn(primary)
 dock.replaceChildren(...entries.map(([i,name,action])=>{
  const icon=i===6?storefront:railIcon(i,lobby)
  const b=button(icon+'<span>'+name+'</span>',()=>{
   document.querySelectorAll<HTMLDialogElement>('.menu-detail[open]').forEach(d=>d.close())
   panel.inert=false
   action()
  },i===3?'center-key'+(lobby?' launch':''):'')
  b.dataset.menu=String(i)
  b.setAttribute('aria-label',name)

  if(i===active)b.setAttribute('aria-current','page')
  if((i===4&&(canForge(save)||canLevel(save)))||(i===7&&save.relicTickets>0))b.classList.add('claim')
  return b
 }))
 syncDots=lobby?lobbyDots(dock,save):undefined
 if(lobby){syncDots!(goals(save).some(t=>t.ready));syncLaunch(save)}
}
function home(){
 bindReader(save,!testing&&!benchMode?saveKey():undefined)
 syncPage=undefined
 if(attached!==save){
  attached=save;banner='';autosave=elapsedIdle=0
  if(save.interrupted&&!testing&&!blocked&&!account?.conflict){
   const report=recoverRun(save)
   const written=persist()
   if(report)showReceipt(report,written===true)
  }
  restoreIdle()
 }
 hero=save.run.pilot
 dress(save)
 game=null;debug.hidden=true;hud.innerHTML='';paused=false
 const profile=account?'계정 · 진행도':'Google 계정 연결'
 const debugMode=button(testing?'일반 모드 복귀':'테스트 모드',toggleTest)
 const top=button(icon('user')+'<span>'+profile+'</span>',()=>accountMenu(),'profile')
 debugMode.innerHTML=icon('test')+'<span>'+debugMode.textContent+'</span>'
 debugMode.setAttribute('aria-label',testing?'일반 모드 복귀':'테스트 모드')
 show('<div class="lobby-top"><b class="wallet-gold" data-recharge="cash-gold">'+icon('coin')+save.gold.toLocaleString()+' G</b>'+
  '<b class="wallet-blue" data-recharge="cash-blue">'+walletGem+'<span></span></b><b class="wallet-red" data-recharge="cash-red">'+walletGem+'<span></span></b></div>'+city())
 const settings=button(lobbyIcon('gear'),()=>{
  if(autosave>0){persist();autosave=0}
  const mode=testing?'테스트 모드 · 본 진행도와 별도 저장':account?'Google 계정으로 플레이 중':'게스트 · 이 기기에만 저장'
  const hint=testing?'일반 모드에서 기존 기록을 이어갈 수 있어요.':'테스트 모드의 성장과 보상은 따로 저장돼요.'
  show('<header>'+lobbyIcon('gear')+'<div><h2>설정</h2><small>'+mode+'</small></div></header>',
   ...(testing?[]:[top]),soundPanel(),motionControl(),dialogueControl(),displayOptions(),button('첫 전투 연습 다시 하기',beginPractice,'revisit-practice'),debugMode,button('돌아가기',home))
  debugMode.insertAdjacentHTML('afterend','<p>'+hint+'</p>')
  const guide=button('<i aria-hidden="true">?</i>가이드',openGuide,'help-key')
  guide.setAttribute('aria-label','가이드')
  guide.setAttribute('aria-haspopup','dialog')
  panel.querySelector('header')!.append(guide)
  panel.className='options preferences';menu(-1)
 })
 settings.setAttribute('aria-label','설정')
 const head=panel.querySelector('.lobby-top')!
 const who=button(avatar(save)+'<em></em>',()=>{
  playerCard(save,account,testing,{
   preview:frame=>openShop({tab:frame===4?'pass':'looks',frame}),
   account:()=>{if(autosave>0&&persist())autosave=0;accountMenu()},
   weekly:()=>openWeekly(),
   update:value=>{
    if(blocked||accountBusy||account?.conflict)return false
    const previous=save.identity
    save.identity=value
    if(!persist()){save.identity=previous;return false}
    who.querySelector('.avatar-art')!.outerHTML=avatar(save)
    return true
   }
  })
 },'face')
 who.setAttribute('aria-label','내 프로필')
 head.prepend(who);head.append(settings)
 head.querySelectorAll<HTMLElement>('[data-recharge]').forEach(el=>{
  el.setAttribute('role','button');el.tabIndex=0
 })

 panel.className='home'
 displayAway()
 updateDialogue=mountDialogue(panel,save.run.pilot,save)
 refreshEquipment(save)
 panel.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>b.onclick=()=>details(b.dataset.action!,save,persist,home,start))
 update(panel,save,performance.now()<until?banner:'')
 const rank=document.createElement('button')
 rank.onclick=()=>openRanking()
 rank.className='history-key reserved-rank'
 rank.setAttribute('aria-label','랭킹')
 rank.innerHTML='<svg class="lobby-icon" viewBox="0 0 48 48" aria-hidden="true" stroke="#191535" stroke-width="3" stroke-linejoin="round"><path d="M4 23H17V40H4Z" fill="#c3dbff"/><path d="M31 27H44V40H31Z" fill="#e7a875"/><path d="M16 17H32V40H16Z" fill="#ffd251"/><path d="M24 2L27 8L34 9L29 14L30 21L24 18L18 21L19 14L14 9L21 8Z" fill="#fff57b"/><path d="M21 28L25 25V35" fill="none" stroke-width="3.8"/></svg>랭킹'
 const guide=button(lobbyIcon('book')+'도감',()=>book(6),'history-key field-guide')
 guide.setAttribute('aria-label','전투 도감')
 panel.querySelector('.city-run')!.append(rank,guide)
 const strip=button('',openSkills,'battle-strip')
 strip.setAttribute('aria-label','로비 자동 스킬 보기')
 panel.querySelector('article')!.append(strip)
 showRecruit()
 syncStrip()
 mountTraining()
 updateDebut=mountConcert(panel,save,persist,start,()=>details('map',save,persist,home,start))
 updateDebut()
 menu(3)
 warmMenuArt()
}
function toggleTest(){if(!blocked&&autosave>=1)persist();hero=0;testing=!testing;save=read(saveKey());home()}
function book(page:number){
 syncPage=undefined
 const labels=['무기','패시브','적과 보스','진화','장비','스킬']
 const tabs=[0,1,5,3,4,2].map(i=>{
  const label=labels[i]
  const tab=button(label,()=>book(i),i===page?'selected':'')
  if(i===5)tab.setAttribute('aria-label','스킬 도감')
  if(i===page)tab.setAttribute('aria-current','page')
  return tab
 })
 const narrative=button('이야기',()=>book(6),page===6?'selected':'')
 if(page===6)narrative.setAttribute('aria-current','page')
 narrative.setAttribute('aria-label','이야기 도감')
 tabs.unshift(narrative)
 if(page===6){
  const d=save.run.difficulty
  show(menuHeader('codex','전투 도감','첫 공연의 비밀',save)+'<nav></nav>'+concertShelf(save),button('도시 지도 보기',()=>details('map',save,persist,home,start)))
  panel.className='guide rush-panel combat-book album-shelf'
  menu(-1,()=>book(page))
  panel.querySelector('nav')!.append(...tabs)
  panel.querySelectorAll<HTMLButtonElement>('[data-read-page]').forEach(b=>b.onclick=()=>openConcert(save,persist,Number(b.dataset.readPage),d))
  return
 }
 if(page>=3){
  const count=page===5?'스킬 해금 '+availableCount(save)+' / '+fieldSkills.length:page===4?'장비 '+save.seen.length+' / '+gear.length:'스킬 조합 '+allCombos.length+'종'
  show(menuHeader('codex','전투 도감',count,save)+'<nav></nav><div class="columns"><div class="catalog"></div><div class="detail"></div></div>'+(page===5?'<div class="note">'+skillNote(save)+'</div>':''))
  panel.className='base rush-panel combat-book'
  panel.dataset.room=page===5?'6':page===4?'5':'7'
  panel.querySelector('nav')!.append(...tabs)
  if(page===5)skillLibrary(save,$('.catalog'),$('.detail'),describe,persist)
  else if(page===4)gearLibrary(save,$('.catalog'),$('.detail'))
  else evolutionLibrary(save,$('.catalog'),$('.detail'),persist)
  menu(-1,()=>book(page))
  return
 }
 show(menuHeader('codex','전투 도감','전장 수첩',save)+'<nav></nav>'+battleBook(page,sector(save.run).chapter,save.run.difficulty),button('돌아가기',home))
 panel.className='guide rush-panel combat-book';menu(-1,()=>book(page))
 panel.querySelectorAll<HTMLButtonElement>('.guardian-skill').forEach(b=>{
  b.onclick=()=>practice(Number(b.dataset.chapter),Number(b.dataset.index),save.run.pilot,save.run.difficulty)
 })
 panel.querySelector('nav')!.append(...tabs)
}
function openGuide(){
 const arrival=arrivals.get(save)
 const pilot=arrival&&arrival.until>performance.now()?arrival.pilot:undefined
 const step=nextStep(save,encounter(save),pilot)
 const guide=()=>{
  home()
  panel.querySelector<HTMLButtonElement>('.lobby-top [aria-label="설정"]')!.click()
  openGuide()
 }
 const next=button('',()=>{
  next.closest('dialog')?.close()
  const {action}=step
  if(action==='crew'){
   const focus=pilot??crewGates.indexOf(nextRecruit(save)!)
   arrivals.delete(save)
   home()
   crewDialog(save,hero,i=>{save.run.pilot=hero=i;saveBuild();home()},focus>=0?focus:hero,drawCrew)
  }
  else if(action==='train')returnToGoal(trainingGoal(save,step.row??0,1))
  else if(action==='gear')openBase(0,undefined,undefined,false,guide)
  else if(action==='draw')openDraw(guide)
  else if(action==='skills')openSkills(guide)
  else details(action,save,persist,home,start,()=>book(3),beginPractice)
 },'next-step')
 showStep(next,step)
 details('growth',save,persist,home,start,()=>book(3),beginPractice,next)
}
function syncStrip(){
 const strip=panel.querySelector<HTMLElement>('.battle-strip')
 if(!strip)return
 const arrived=arrivals.get(save)
 if(arrived&&arrived.until<performance.now())arrivals.delete(save)
 const h=save.run.pilot,n=unlockedCount(save),lv=save.crew[h].lv,key=[h,n,lv].join('/')
 if(strip.dataset.key!==key){
  strip.dataset.key=key
  strip.innerHTML='<span><b>자동 스킬</b><strong>'+n+' / 6 ›</strong></span>'+Array.from({length:6},(_,i)=>
   '<i class="'+(i<n?'':'sealed')+'">'+moveArt(h,i)+(i<n?'':'<u>'+lockIcon+'</u>')+'</i>').join('')
 }
 const a=encounter(save)?.auto
 if(a)strip.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('firing',i<n&&a.g.t-(i?a.last[i]:a.g.signature.burstAt)<.55))
}

let renderTraining:ReturnType<typeof lobbyTraining>|undefined
function syncTraining(){
 renderTraining?.(blocked,encounter(save)?.lastFailure)
}
function mountTraining(){
 renderTraining=lobbyTraining(panel.querySelector('article')!,save,(i,count=1,held=false)=>{
  if(blocked||accountBusy||account?.conflict||!panel.classList.contains('home'))return
  const plan=i===undefined?recommendedTraining(save.up,save.gold):trainingPlan(save.up,i,count)
  if(!plan.count)return
  if(plan.price>save.gold){
   if(i!==undefined&&!held)openWallet(trainingGoal(save,i,count))
   return
  }
  // Keep the array shared with the live encounter, then commit all tracks once.
  const prev=save.up.slice(),gold=save.gold,peak=save.run.peak
  save.up.splice(0,prev.length,...plan.levels)
  save.gold-=plan.price
  if(!commitProfile(held)){
   save.up.splice(0,prev.length,...prev)
   save.gold=gold;save.run.peak=peak
   syncTraining()
   return
  }
  cue('coin',.34,.18)
  refreshEquipment(save)
  update(panel,save,performance.now()<until?banner:'')
  syncTraining()
  panel.querySelectorAll<HTMLElement>('.training-row').forEach(row=>{
   const stat=Number(row.dataset.stat)
   if(prev[stat]===save.up[stat])return
   row.classList.remove('returned')
   prizePulse(row.querySelector('.bonus'))
   if(i!==undefined&&!held)celebrate(row.querySelector('.lobby-icon'),'Lv.'+save.up[i])
  })
  prizePulse(panel.querySelector('.readout-score b'),80)
  if(held&&i!==undefined&&save.up[i]<statCap(i))return
  if(i===undefined){
   const changed=plan.levels.filter((v,k)=>v>prev[k]).length
   rewardMoment({area:'street',key:'training',title:'추천 강화 +'+plan.count.toLocaleString('ko-KR'),
    detail:changed+'개 능력치 · '+plan.price.toLocaleString('ko-KR')+' G 사용',art:lobbyIcon('bolt'),size:plan.count>=100?1:0,tone:aquaSky})
  }else if(save.up[i]===statCap(i)||Math.floor(prev[i]/10)<Math.floor(save.up[i]/10)){
   const major=save.up[i]===statCap(i)||Math.floor(prev[i]/100)<Math.floor(save.up[i]/100)
   rewardMoment({area:'street',key:'training',title:training[i].name+' Lv.'+save.up[i],
    detail:save.up[i]===statCap(i)?'최고 레벨 달성':'누적 효과 +'+Number(bonus(i,save.up[i]).toFixed(2))+training[i].unit,
    art:upgradeIcon(i),size:major?1:0,tone:major?undefined:aquaSky})
  }
 },tab=>{
  if(tab===2){openBase(0);return}
  if(tab===3){start();return}
  const owner=save
  supplyRoom(owner,()=>owner===save&&!blocked&&!accountBusy&&!account?.conflict&&!!persist(),()=>{
   update(panel,save,'');syncTraining()
   prizePulse(panel.querySelector('.supply-open'))
  },tab,()=>{if(save===owner&&panel.classList.contains('home'))openBase(0)})
 })
 syncTraining()
}
function beginPractice(){
 start(false,new Practice(sound))
}
function leavePractice(g:Practice){
 if(g!==game)return
 if(save.lesson==='new'){save.lesson='later';persist()}
 home()
}
// Chrome may discard the next synthetic click after a joystick drag.
// Handle a fresh tap on a result action. A drag release, scroll or second
// finger cannot activate it, and preventing default avoids a second click.
function resultAction(label:string,action:()=>void,cls=''){
 const b=button(label,action,cls)
 let start:Touch|undefined
 b.addEventListener('touchstart',e=>{
  start=e.touches.length===1?e.changedTouches[0]:undefined
 },{passive:true})
 b.addEventListener('touchcancel',()=>{start=undefined},{passive:true})
 b.addEventListener('touchend',e=>{
  const first=start,t=e.changedTouches[0]
  start=undefined
  if(!first||!t||e.touches.length||first.identifier!==t.identifier)return
  e.preventDefault()
  if(Math.hypot(t.clientX-first.clientX,t.clientY-first.clientY)>=12)return
  if(b.isConnected&&b.contains(document.elementFromPoint(t.clientX,t.clientY)))b.click()
 },{passive:false})
 return b
}
function practiceComplete(g:Practice){
 if(g!==game)return
 game=null;paused=false;resultSound(true);hud.replaceChildren();debug.hidden=pauseButton.hidden=true
 const gained=finishPractice(save,g,persist)
 show(practiceSummary(gained,save),resultAction('로비로',home,'primary'),resultAction('실전 전투 시작',start))
 panel.className='intermission lesson-end'
 if(gained>=0)rewardMoment({area:'results',key:'practice',title:'훈련 완료!',detail:gained?'+'+gained+' G':'4단계 성공',size:2})
}
function start(guided=false,scenario?:Game){
 trail.clear()
 if(!testing&&autosave>0){persist();autosave=0}
 acc=0;prev=0
 updateDebut=undefined
 updateDialogue=undefined
 panel.replaceChildren();panel.className=''
 delete panel.dataset.dock
 hero=save.run.pilot
 dress(scenario instanceof Practice||scenario?.weekly?.ranked?scenario.circuit.profile:save)
 releaseTouch()
 game=scenario??new Game(save.up,sound,hero,0,save)
 bossMusic=!!game.duel
 soundRoom(bossMusic?'boss':game.weekly?'weekly':'battle')
 game.guided=guided
 game.msg(launchMessage(game))
 game.test=testing;paused=false;speed=1;panel.hidden=true;debug.hidden=!testing||!!scenario;tools();keys.clear()
}
function closeWeekly(g:Game){
 const course=g.weekly!
 if(course.ranked){
  const run=challenge,card=course.card(g)
  challenge=undefined;game=null;paused=false;resultSound(card.cleared,g.hp<=0);hud.replaceChildren();debug.hidden=pauseButton.hidden=true
  const completed=run&&card.cleared
  const go=button('검증전 순위',()=>openRanking(true),'primary')
  show('<div class="server-review"><h2>검증전 · '+(completed?'90초 완주':'도전 종료')+'</h2>'+metric(card)+
   '<p role="status">'+(completed?'서버에서 이동 기록을 확인하고 있어요.':'90초를 생존한 기록만 등록돼요.')+'</p></div>',go,button('로비',home))
  panel.className='server-end debrief'
  if(run&&completed){
   const status=panel.querySelector<HTMLElement>('.server-review p')!
   void run.client.submit({...run.entry,inputs:course.inputs}).then(result=>{
    if(status.isConnected)status.textContent=verified(result)
   },error=>{
    if(status.isConnected)status.textContent=notice(error)+(run.client.pending()?' 검증전 순위에서 다시 보낼 수 있어요.':'')
   })
  }
  return
 }
 const result=finishWeekly(save,g)
 game=null;paused=false;resultSound(!!result?.card.cleared,g.hp<=0);hud.innerHTML='';debug.hidden=true
 if(!testing)save.run.last=Math.max(save.run.last,gameTime())
 const saved=persist()
 if(!result){openWeekly(g.hero,course.tier);return}
 const next=()=>openWeekly(g.hero,course.tier)
 const retry=button('다시 도전',()=>{
  const again=enterWeekly(save,g.hero,course.tier,sound)
  if(again?.weekly?.week===course.week)start(false,again)
  else next()
 },'primary')
 show(weeklyResult(g,result)+(saved?'':'<p>기록을 저장하지 못했어요. 저장 상태를 확인해 주세요.</p>'),retry,button('주간 서버',next),button('로비',home))
 panel.className='server-end debrief'
 if(saved)weeklyHighlights(result)
}
function finish(g:Game){
 if(g!==game)return
 if(g.weekly){closeWeekly(g);return}
 const personalBest=g.t>save.best
 const result=settleSortie(save,g)
 if(!result)return
 if(!testing)save.run.last=Math.max(save.run.last,gameTime())
 const saved=persist()
 game=null;paused=false;resultSound(g.won,g.hp<=0||g.timedOut);hud.innerHTML='';debug.hidden=true
 // Revisiting the receipt must never settle or credit the sortie twice.
 const renderReport=(offset=0)=>{
  syncPage=undefined
  const target=g.powerTarget
  const boost=target&&g.relayCount>g.previousCuts?targetName(target)+' 보스 HP −'+g.relayCount*perCut+'%':''
  const retry=button('다시 전투',start,boost?'':'primary')
  const back=button(boost?'로비로 · '+boost:'로비',()=>{
   if(boost)announce(boost+' 적용 · 보스 격파까지 유지')
   home()
   if(boost)showWeakened(panel,g)
  },boost?'primary':'')
  if(boost){
   back.setAttribute('aria-label','로비')
   back.setAttribute('aria-description',boost+' 적용')
  }
  show(settlement(g,result,goals(save).filter(t=>t.ready).length,claimable(save).length),
   ...(boost?[back,retry]:[retry,back]))
  panel.className='debrief'
  bindPins(panel,save,persist)
  const gear=panel.querySelector<HTMLButtonElement>('[data-result=equipment]')
  const awards=panel.querySelector<HTMLButtonElement>('[data-result=goals]')
  const scroller=panel.querySelector<HTMLElement>(".sortie-report")!
  scroller.scrollTop=offset
  const revisit=()=>{
   const top=scroller.scrollTop
   return ()=>renderReport(top)
  }
  const improve=panel.querySelector<HTMLButtonElement>('[data-improve]')
  if(improve)improve.onclick=()=>openBase(0,Number(improve.dataset.improve),revisit(),true)
  const dodge=panel.querySelector<HTMLButtonElement>('[data-dodge]'),brain=g.boss?.guardian
  if(dodge&&brain)dodge.onclick=()=>practice(g.mission.chapter,brain.cast?.slot??Math.max(0,brain.index-1)%2,g.hero,save.run.difficulty,brain.cast)
  bindLoot(panel,result.gains.report,save,uid=>openBase(0,uid,revisit()))
  if(gear)gear.onclick=()=>openBase(0,undefined,revisit())
  if(awards)awards.onclick=()=>openGoals(undefined,revisit())
  const pass=panel.querySelector<HTMLButtonElement>('[data-result=pass]')
  if(pass)pass.onclick=()=>openShop({tab:'pass',report:revisit()})
 }
 renderReport()
 if(saved)settlementHighlights(g,result,personalBest)
}
function guideComplete(g:Game){
 g.guided=false
 paused=true;pauseButton.hidden=true;pauseMusic(true);keys.clear()
 show(sortieHeader(g,'첫 전원 차단 성공!',targetName(g.powerTarget!)+' 보스 최대 HP −'+perCut+'%')+
  cutSummary(g,true)+'<div class="result-goal">지금 정산해도 약화는 유지돼요.<br>계속하면 전원을 두 개 더 끊을 수 있어요.</div>',
  button('계속 전투',pause,'primary'),button('약화 적용 · 정산하기',()=>finish(g)))
 panel.className='intermission'
 firstCutHighlight(g)
}
function pausePanel(info:string,exit:HTMLButtonElement,weekly=false){
 const resume=button('계속하기',pause,'primary')
 show('<div class="sortie-report">'+info+'</div>')
 // Keep focus and reading order in the same order as the top controls.
 panel.firstElementChild!.prepend(exit,resume)
 panel.querySelector('.sortie-report')!.prepend(pauseSwitch())
 panel.className=weekly?'server-end intermission':'intermission'
}
function openRoutes(g:Game,fromPause=false){
 if(game!==g||!g.hunting||g.choices.length||!fromPause&&(!panel.hidden||paused))return
 const ids=[g.hero,...g.activeSkills]
 let id=ids.find(i=>g.evolutions.has(i))??g.hero,key=routeKey(g.recipe(id))
 let lens=g.links.lenses.get(id)??-1
 if(!fromPause){paused=true;pauseButton.hidden=true;releaseTouch();pauseMusic(true);keys.clear();backupRun(g,true)}
 const render=(focus:string)=>{
  show(routePanel(g,id,key,lens))
  panel.className='route-screen'
  const box=panel.querySelector<HTMLElement>('.route-modal')!
  box.onclick=e=>{
   const b=(e.target as Element).closest('button')
   if(!b||b.disabled||game!==g||!paused)return
   if(b.hasAttribute('data-route-close')){pause();return}
   if(b.hasAttribute('data-route-link')){
    if(g.links.select(g,id,key,lens)){
     updateHud(hud,g,hud.querySelector('output')?.textContent||'')
     render('[data-route-close]:last-of-type')
    }
    return
   }
   if(b.dataset.routeWeapon!==undefined){
    id=Number(b.dataset.routeWeapon)
    key=routeKey(g.recipe(id));lens=g.links.lenses.get(id)??-1
    render('[data-route-weapon="'+id+'"]')
   }else if(b.dataset.routeMode){
    const active=b.dataset.routeMode==='active'
    if(active===(key>=6))return
    const current=routeKey(g.recipe(id))
    if(active===(current>=6)){
     key=current;lens=g.links.lenses.get(id)??-1
    }else{
     key=active?6+ids.find(i=>i!==id)!:branches[id].find(r=>g.levels[r.passive+6])?.passive??0
     lens=-1
    }
    render('[data-route-mode="'+b.dataset.routeMode+'"]')
   }else if(b.dataset.routePartner!==undefined){
    key=6+Number(b.dataset.routePartner)
    render('[data-route-partner="'+b.dataset.routePartner+'"]')
   }else if(b.dataset.routeLens!==undefined){
    const next=Number(b.dataset.routeLens)
    lens=next===lens?-1:next
    render('[data-route-lens="'+next+'"]')
   }else if(b.dataset.routePassive!==undefined){
    key=Number(b.dataset.routePassive);lens=-1
    render('[data-route-passive="'+key+'"]')
   }
  }
  box.querySelector<HTMLElement>(focus)?.focus({preventScroll:true})
 }
 render('[data-route-weapon="'+id+'"]')
}
hud.addEventListener('click',e=>{
 if(game&&(e.target as Element).closest('[data-route-open]'))openRoutes(game)
})
function pause(){
 if(!game||game.choices.length)return
 paused=!paused;panel.hidden=!paused;pauseButton.hidden=paused;releaseTouch()
 if(paused&&game instanceof Practice){
  const drill=game
  pauseMusic(true)
  pausePanel(sortieHeader(drill,'연습 일시 정지','기록과 장비에 영향을 주지 않아요.'),button('연습 나가기',()=>leavePractice(drill)))
  return
 }
 if(paused&&game.weekly){
  pauseMusic(true)
  pausePanel(weeklyPause(game),button('도전 포기',()=>finish(game!)),true)
  return
 }
 if(paused){
  backupRun(game,true)
  pauseMusic(true)
  const info=sortieHeader(game,'일시 정지',heroes[game.hero].job+' · '+game.location)+(game.finalRules?readiness(game.finalRules):'')+cutSummary(game,true)+summary(game)
  const close=game.guided&&game.relayCount?'차단 성공 · 정산 후 종료':'정산 후 종료'
  const leave=button(close,()=>finish(game!),'leave-sortie')
  leave.insertAdjacentHTML('afterbegin','<small aria-hidden="true">로비로 나가기</small>')
  leave.setAttribute('aria-description','전투 보상을 확인하고 로비로 나가요.')
  pausePanel(info,leave)
  const g=game,id=g.reservedWeapon
  if(g.hunting){
   const inspect=button('진화 조합　›',()=>openRoutes(g,true),'route-inspect')
   panel.querySelector('.sortie-banner')?.after(inspect)
   if(g.duel&&g.finalRules?.counter){
    const drills=document.createElement('div')
    drills.className='duel-drills'
    inspect.after(drills)
    drills.append(inspect,button('서버 역류 연습　›',()=>practice(g.mission.chapter,feedbackSlot,g.hero,g.mission.difficultyIndex),'feedback-practice'))
   }
  }
  if(id>=0){
   const cancel=button(kitIcon(id)+'<strong class="order-copy">Lv.'+(g.lv+1)+'에 '+items[id].name+' 강화</strong><b>예약 취소</b>',()=>{
    g.reservedWeapon=-1
    g.reserveUpgrade=false
    cancel.remove()
    updateHud(hud,g,hud.querySelector('output')?.textContent||'')
   },'cancel-order')
   panel.querySelector('.sortie-report')?.prepend(cancel)
  }
 }
 else pauseMusic(false)
}
function summary(g:Game){
 const tiles=g.levels.map((n,i)=>{
  if(!n)return ''
  const evolved=g.evolutions.has(i),art=kitIcon(i,evolved)
  return '<div>'+(isWeapon(i)?rankedIcon(art,weapon(i).rarity):art)+(evolved?g.recipe(i).name:items[i].name)+' <b>'+(evolved?'★':'Lv.'+n)+'</b></div>'
 })
 const ranks=g.circuit.rank.map((n,i)=>n?'<div>'+rankedIcon(ability(i+12),fieldSkills[i].rarity)+fieldSkills[i].name+' <b>Lv.'+n+'</b></div>':'')
 const evolved=Array.from(g.circuit.evo,i=>allCombos[i].name)
 return goalStrip(g)+nextSkill(g.circuit.profile,g.t)+'<div class="sortie-loadout">'+tiles.join('')+ranks.join('')+'</div><small class="sortie-help">'+(evolved.length?evolved.join(' · ')+'<br>':'')+'드래그 또는 방향키로 이동 · 초록 보석으로 레벨업<br>경험치 '+g.xp+' / '+g.need+' · 무기 최대 강화 '+g.maxedWeapons+' / 3</small>'
}
function arsenalComplete(g:Game,id:number){
 if(g.maxedWeapons===3)rewardMoment({area:'fight',key:'arsenal',size:2,title:'무기 3종 최대 강화!',detail:'전용 무기와 액티브 2개 모두 Lv.3',art:kitIcon(id)})
}
function orderControl(g:Game,id:number){
 const control=button('',()=>{g.reserveUpgrade=!g.reserveUpgrade;refresh()},'turn-order')
 control.setAttribute('role','switch')
 control.setAttribute('aria-label','스킬 선택 시 다음 레벨에 무기 강화 예약')
 function refresh(){
  control.setAttribute('aria-checked',String(g.reserveUpgrade))
  const next=g.reserveUpgrade?'Lv.'+(g.lv+1)+'에 '+items[id].name+' 자동 강화':'다음 레벨에도 직접 선택'
  control.innerHTML=kitIcon(id)+'<strong class="order-copy">스킬을 먼저 고르면<small>'+next+'</small></strong><b>'+ (g.reserveUpgrade?'예약 켬':'예약 끔')+'</b>'
  control.setAttribute('aria-description',next)
 }
 refresh()
 return control
}
function activeLink(g:Game){
 const level=g.levels[g.hero],next=g.activeCount+2
 const prefix=['키보드','붓','기타'][g.hero]+' 연동 · '
 return prefix+(next>level?'공격 가속 · 융합 가능':'진화창에서 융합 가능')
}
import {protectChoices} from './presentation/choiceInput'
function choice(g:Game){
 quietMusic(true)
 cue('magic',.5,.45,1,'draft',true)
 pauseButton.hidden=true
 const c=g.circuit,draft=g.choices[0]>=skillOffset
 const cards=g.choices.map((x,j)=>{
 const pick=()=>{
  if(panel.hidden||game!==g||!g.choices.includes(x))return
  if(g instanceof Practice&&x!==practiceCard)return
  const before=g.circuit.evo.size
  const source=panel.querySelectorAll<HTMLButtonElement>('.pick')[j]
  const from=spot(source?.querySelector('.pick-art')??null)
  const badge=source?.querySelector('.pick-art>:first-child')?.outerHTML
  g.choose(x);quietMusic(false);panel.hidden=true;pauseButton.hidden=false
  if(from&&badge&&x>=0){
   // The new weapon slot must exist before measuring the landing point.
   if(x<skillOffset||g.reservedWeapon>=0)updateHud(hud,g,hud.querySelector('output')?.textContent||'')
   chosenCard(from,badge,x<skillOffset?x:null,source.style.getPropertyValue('--tint'))
   if(x<skillOffset)arsenalComplete(g,x)
  }
  if(!(g instanceof Practice)&&g.circuit.evo.size>before&&checkpoint(save,g))persist()
 }
 if(x<0)return button((x===-1?ability(16):icon('coin'))+'<b>'+(x===-1?'체력 +30':'골드 +'+(15+5*(-x-2)))+'</b>',pick,'pick')
 const skill=x>=skillOffset,i=x-skillOffset,d=fieldSkills[i],item=items[x],level=skill?c.rank[i]:g.levels[x]
 const common=skill?commonFor(i):undefined
 const next=level+1,rarity=skill?d.rarity:weapon(x).rarity,kind=skillRanks[rarity]
 const link=draftRecipe(g,x)
 const completesSet=!skill&&next===3&&g.maxedWeapons===2
 const starter=x===g.hero&&g.lv<=6&&c.profile.best<30*WAVE_SECONDS
 const linkHint=!skill&&!level&&x!==g.hero?activeLink(g):''
 const hint=completesSet?'3종 완성':starter?'초반 추천':skill&&c.survival===i&&!link?.badge?'생존 추천':link?.badge||(next===3?'최대 강화':'')
 const role=common?'공용 · '+common.tag:skill?(d.owner>=0?heroes[g.hero].name+' 전용':familyName[skillFamily(i)]):x===g.hero?heroes[g.hero].name+' 전용 무기':'액티브 '+(g.activeCount+Number(!level))+'/2'
 const debut=skill&&c.debut===i&&!level
 const fresh=common&&!level&&c.profile.draws.unread.shared.includes(commonIndex(i))
 const rank=level?'Lv.'+level+' → '+(next===3?'MAX':next):fresh?newBadge+' Lv.1':debut?'첫 등장 · Lv.1':'습득 · Lv.1'
 const color=colors[rarity]
 const html='<div class="pick-art">'+(skill?ability(i+12):kitIcon(x))+'<small>'+kind+'</small></div>'+
 '<div class="pick-info"><div><b>'+ (skill?d.name:item.name)+'</b><strong>'+rank+'</strong></div>'+
 '<div>'+(skill?(level?'강화 후 · ':'')+describe(i,level):g.manual?weaponStep(x,level):item.desc)+'</div>'+(!skill?weaponChange(g,x):'')+
 (linkHint?'<div class="signature-link">'+linkHint+'</div>':'')+(link?.html||'')+
 '<div class="ticks">'+Array.from({length:3},(_,n)=>'<i class="'+(n<level?'earned':n===level?'next':'')+'"></i>').join('')+
 '<small>'+role+'</small>'+(hint?'<small>'+hint+'</small>':'')+'</div></div>'
 const card=button(html,pick,'pick')
 const exclusive=skill?d.owner===g.hero:x===g.hero
 if(exclusive){
  card.classList.add('exclusive')
  card.querySelector('.ticks small')?.classList.add('exclusive-tag')
 }
 if(skill&&targetCard(g,i)>=0){
  card.classList.add('on-target')
  card.querySelector('.ticks')!.insertAdjacentHTML('beforeend','<small class="pin-tag">목표</small>')
 }
 card.style.cssText='--tint:'+color+';'+skillFrame(rarity)
 card.dataset.rarity=String(rarity)
 card.dataset.grade=kind
 if(link?.badge)card.classList.add('evolves')
 if(debut)card.classList.add('debut')
 card.setAttribute('aria-keyshortcuts',String(j+1))
 return card
 })
 protectChoices(cards,g)
 const mark=draft
  ? '<path d="M14 1Q15 12 26 14Q15 16 14 27Q12 16 2 14Q12 12 14 1M24 1l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>'
  : '<path d="M1 13 14 2l13 11v7L14 10 1 20zm0 10 13-10 13 10v6L14 21 1 29Z"/>'
 const title=draft?(g.bonusChoice?'전원 보너스 · 스킬':'스킬 선택'):'무기 강화 · 액티브'
 const ready=pendingLevels(g.lv,g.xp)
 const progress=draft?'<div class="draft-note">이번 전투에만 적용돼요</div>':'<div class="draft-progress">무기 최대 강화 '+g.maxedWeapons+' / 3</div>'
 const path=ready?'<div class="draft-path" aria-label="이미 모은 경험치로 이어질 순서">다음 '+Array.from({length:Math.min(ready,3)},(_,i)=>{
  const lv=g.lv+i+1
  const key=!i&&g.lastUpgrade>=0?'선택에 따라 결정':lv%2||!g.canTrain?'스킬':'무기'
  return '<b>Lv.'+lv+' '+key+'</b>'
 }).join(' › ')+(ready>3?' …':'')+'</div>':''
 const extra=ready?'<div class="draft-queue">'+(g.lastUpgrade>=0?'레벨 +'+ready:'선택 '+ready+'회 더')+'</div>':''
 show('<div class="pick-title"><svg viewBox="0 0 30 30" aria-hidden="true">'+mark+'</svg><div class="draft-heading"><h2>'+title+'</h2>'+progress+'</div><div class="pick-level">Lv. '+g.lv+extra+'</div></div>'+path+(draft?goalStrip(g,true):''),...cards)
 panel.className=draft?'skillpick rewards':'loot rewards'
 if(g.lastUpgrade>=0)panel.querySelector('.pick-title')!.after(orderControl(g,g.lastUpgrade))
 if(g instanceof Practice){practiceChoice(panel,g,resultAction('연습 나가기',()=>leavePractice(g),'lesson-exit'));return}
 if(draft&&c.rolls>0)panel.firstElementChild!.append(button('↻ 새로고침　'+c.rolls,()=>{c.rolls--;g.choices=c.offers(g.bonusChoice);choice(g)}))
}
function tools(){
 let g=game;if(!g)return
 debug.innerHTML='<strong>TEST　 /　 F2 닫기</strong><br>'
 function add(s:string,fn:()=>void){debug.append(button(s,()=>{if(!panel.hidden)return;fn();tools()}))}
 for(let n of [1,2,5,10,30])add((speed===n?'●':'')+'×'+n,()=>speed=n)
 debug.append(document.createElement('br'))
 for(let n of [0,5,10,15,20,25,29,30])add(clock(n*WAVE_SECONDS),()=>g!.seek(n))
 add('다음 전원',()=>{
  const next=g!.relay&&g!.t<g!.relay.start?g!.relay.start:g!.nextRelay
  if(Number.isFinite(next))g!.seek(next/WAVE_SECONDS)
 })
 debug.append(document.createElement('br'))
 add('무적 '+(g.god?'ON':'OFF'),()=>g!.god=!g!.god);add('자동 선택 '+(g.auto?'ON':'OFF'),()=>g!.auto=!g!.auto)
 add('자동 이동 '+(g.drive?'ON':'OFF'),()=>g!.drive=!g!.drive);add('레벨업',()=>{g!.xp=Math.max(g!.need,g!.xp)});add('무기 MAX',()=>{for(const i of [g!.hero,...g!.activeSkills,...[3,12].filter(x=>!g!.levels[x])].slice(0,3))g!.levels[i]=3});add(items[6].name,()=>g!.levels[6]=Math.max(1,g!.levels[6]))
 add('패시브 MAX',()=>g!.levels.fill(3,6,12));add('진화 상자',()=>g!.reward(10));add('보스',()=>g!.spawn(9));add('적 500',()=>{g!.enemies=[];g!.target=500})
 add('테스트 초기화',()=>{if(blocked||localStorage.getItem('agTest')!==loadedSave)return;localStorage.removeItem('agTest');loadedSave=null;save=initial();hero=0;home()})
}
onkeydown=e=>{
 if(panel.classList.contains('welcome'))return
 if(e.repeat||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
 if(game&&!paused&&panel.hidden){
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
 }
 if(e.code==='F2'&&!(game instanceof Practice)&&!accountBusy&&!game?.weekly&&!document.querySelector('dialog[open]')){e.preventDefault();if(!game)toggleTest();else if(testing)debug.hidden=!debug.hidden;else if(!game.choices.length&&confirm('현재 판을 종료하고 별도 테스트 저장으로 전환할까요?')){finish(game);toggleTest();start()}}
 if(e.code==='Escape')pause()
 if(e.code==='KeyM'&&!e.repeat&&game){
  setSound('all')
  panel.querySelector('.mix-mute')?.replaceWith(pauseSwitch())
 }
 if(game?.choices.length&&/^[1-4]$/.test(e.key)&&Number(e.key)<=game.choices.length)
  panel.querySelectorAll<HTMLButtonElement>('button.pick')[Number(e.key)-1]?.click()
}
onkeyup=e=>{keys.delete(e.code)}
onblur=()=>{keys.clear();if(game&&!paused&&!testing)pause()}
const held=(a:string,b:string)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
let touch:{x:number,y:number,id:number}|null=null,tx=0,ty=0
const canvas=$('canvas')
const stick=document.createElement('div')
stick.className='touch-stick'
stick.hidden=true
stick.setAttribute('aria-hidden','true')
stick.append(document.createElement('i'))
$('main').append(stick)
function releaseTouch(){
 touch=null;tx=ty=0;stick.hidden=true
}
canvas.onpointerdown=e=>{
 if(!game||touch||paused||!panel.hidden)return
 canvas.setPointerCapture(e.pointerId)
 touch={x:e.clientX,y:e.clientY,id:e.pointerId}
 if(e.pointerType==='touch'){
 const rect=canvas.getBoundingClientRect()
 stick.style.left=(e.clientX-rect.left)+'px'
 stick.style.top=(e.clientY-rect.top)+'px'
 stick.style.setProperty('--x','0px')
 stick.style.setProperty('--y','0px')
 stick.hidden=false
 }
}
canvas.onpointermove=e=>{
 if(touch?.id!==e.pointerId)return
 tx=e.clientX-touch.x;ty=e.clientY-touch.y
 const scale=Math.min(1,22/(Math.hypot(tx,ty)||1))
 stick.style.setProperty('--x',tx*scale+'px')
 stick.style.setProperty('--y',ty*scale+'px')
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(touch?.id===e.pointerId)releaseTouch()}
canvas.onpointercancel=canvas.onlostpointercapture
window.addEventListener('blur',()=>{keys.clear();releaseTouch()})
document.addEventListener('visibilitychange',()=>{
 if(!testing&&!blocked&&!accountBusy&&!account?.conflict){
 if(document.hidden&&attached===save&&autosave>0){save.run.last=Math.max(save.run.last,gameTime());persist();autosave=0}
 else if(!document.hidden){
  syncResume()
  uploadPending()
 }
 }
 if(document.hidden&&game)backupRun(game,true)
 if(document.hidden&&game&&!paused&&panel.hidden&&!testing)pause()
})
window.addEventListener('pagehide',()=>{
 if(game)backupRun(game,true)
 if(!testing&&!blocked&&!accountBusy&&!account?.conflict&&attached===save&&autosave>0){persist();autosave=0}
})
const pauseButton=button('<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="5" width="7" height="22" rx="2.4"/><rect x="19" y="5" width="7" height="22" rx="2.4"/></svg>',()=>{if(!paused&&panel.hidden)pause()},'pauseBtn')
pauseButton.hidden=true
pauseButton.setAttribute('aria-label','일시 정지')
// Chromium can suppress the first synthetic click after a fast stick drag.
pauseButton.addEventListener('touchend',e=>{
 const touch=e.changedTouches[0]
 if(!touch||document.elementFromPoint(touch.clientX,touch.clientY)!==pauseButton)return
 e.preventDefault()
 if(!paused&&panel.hidden)pause()
},{passive:false})
$('main').append(pauseButton)
let last=performance.now(),acc=0,count=0,stamp=last,prev=0
function frame(now:number){
 requestAnimationFrame(frame)
 let dt=Math.min(.15,(now-last)/1000);last=now
 if(!game)idle(dt,now)
 if(now-stamp>=500&&panel.classList.contains('achievements')&&panel.dataset.goalDay!==dayKey())openGoals()
 if(now-stamp>=500){fps=Math.round(count*1000/(now-stamp));stamp=now;count=0}count++
 let g=game;pauseButton.hidden=!g||!panel.hidden;if(!g||paused||!panel.hidden)return
 acc+=dt*speed
 while(acc>=1/60){
 const cuts=g.relayCount,secured=g.mythicDrops.length,reserved=g.reservedWeapon
 const duel=g.duel,phase=duel?.phase,task=duel?.task,xp=g.xp,kills=g.kills
 const drive=g.drive||g.target&&location.search.includes('bench')
 const moving=touch&&Math.hypot(tx,ty)>5
 const x=drive?Math.cos(g.t):moving?tx:held('D','Right')-held('A','Left')
 const y=drive?Math.sin(g.t):moving?ty:held('S','Down')-held('W','Up')
 if(g.weekly?.ranked)leagueTick(g,x,y)
 else g.tick(1/60,x,y)
 if(!testing&&!gameTime()&&!g.target)save.growth.freezeMs+=17
 acc-=1/60
 if(!!g.duel!==bossMusic){
  bossMusic=!!g.duel
  soundRoom(g.duel?'boss':g.weekly?'weekly':'battle')
  if(g.duel)cue('launch',.42,2,1,'boss-intro',true)
 }else if(duel){
  if(phase!==duel.phase)cue('metal',.58,.8,.76,'phase',true)
  if(!task&&duel.task)cue('chime',.55,.5,1.17,'weakness',true)
 }
 if(g.xp>xp)cue('glass',.088,.53,1.14,'gem')
 if(g.kills>kills+1)cue('snap',.105,.49,.96,'down')
 if(g instanceof Practice){
  if(g.step==='done'&&g.t-g.since>.7){practiceComplete(g);return}
  if(g.choices.length){choice(g);acc=0;break}
  continue
 }
 if(g.won||g.hp<=0||g.timedOut){finish(g);return}
 if(reserved>=0&&g.reservedWeapon<0){
  // Refresh the level and slot in the same frame as the completion banner.
  prev=-Infinity
  arsenalComplete(g,reserved)
 }
 if(!g.weekly&&(g.relayCount!==cuts||g.mythicDrops.length!==secured)&&checkpoint(save,g)){
  if(!testing){
   save.run.last=Math.max(save.run.last,gameTime())
   if(!location.search.includes('bench'))rememberRun(save,g)
  }
  persist()
 }
 if(g.guided&&g.powerTarget&&g.relayCount===1&&!g.choices.length){
  acc=0;guideComplete(g);return
 }
 if(g.choices.length){choice(g);acc=0;break}
 }
 if(g.target)g.wave();g.paint()
 if(g.t>=15&&!g.target&&!g.practice&&!g.weekly)backupRun(g)
 if(now-prev<90)return;prev=now
 if(g instanceof Practice){if(panel.hidden)updatePractice(hud,g);return}
 updateHud(hud,g,testing?'TEST ×'+speed+' · '+fps+' FPS · 적 '+g.enemies.length:'')
}
requestAnimationFrame(frame)
function boot(){
if(!benchMode&&location.protocol!=='file:'&&localStorage.getItem('neonrush:resume'))entryLogin(true)
else if(loadedSave||blocked||location.search.includes('bench'))home()
else entry()
}
if(localBuild||benchMode)boot()
else void syncGameTime().then(boot)
if(location.search.includes('bench')){
 Object.assign(window,{benchmark:(n:number,idle:boolean)=>{
 testing=true;save=initial();start();debug.hidden=true
 const g=game!;g.target=n;g.god=g.auto=true;g.idle=idle;g.levels.fill(3,6,12);for(const id of [g.hero,3,12]){g.levels[id]=3;g.evolutions.add(id)}
 return g
 }})
}
import './equipment.css'

import './rewards.css'
import './presentation/story.css'
import './font.css'
import './presentation/sunny.css'
import './presentation/dock.css'

import './presentation/finish.css'

import {skillRoom} from './presentation/skillRoom'

import './presentation/arcadeLobby.css'

import './presentation/arcadeScreens.css'

import './presentation/stageMap.css'
import './presentation/rushMenus.css'
import './presentation/rushSortie.css'
import './presentation/skillRoom.css'
import './presentation/progression.css'
import './presentation/density.css'
import './presentation/motion.css'
import './presentation/dialogue.css'
import './presentation/nightPanels.css'
import './presentation/streetChrome.css'
import './presentation/progressRooms.css'
import './presentation/codex.css'
import './presentation/fieldHud.css'
import './presentation/fieldPanels.css'
import './presentation/utilityRooms.css'
import './presentation/concert.css'
import './presentation/motionComic.css'
import './presentation/neon.css'
import './presentation/spotlight.css'
import './presentation/encore.css'
import './presentation/streetHud.css'
import './presentation/resonance.css'
