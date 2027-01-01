import {gear,affordable,grades,balance,slots,catalysts,type Profile} from '../meta'
import {quote,training} from '../domain/training'
import {bossIntel,idleIntel} from '../domain/growth'
import {economy,fusionFee} from '../domain/economy'
import {encounter} from '../domain/encounter'
import {position} from '../domain/campaign'
import {wornPieces} from '../domain/gearCatalog'
import {recommendedGear} from '../domain/autoEquip'
import {targetFor,activeCuts,cutLimit,perCut} from '../domain/outage'
import {calendar} from '../application/retention'
import {huntCard} from '../application/growth'
import {openEconomy,num} from './economySheet'
import {lobbyIcon} from './lobbyArt'

export type HelpLink=(tab:number)=>void
export function missionHelp(s:Profile,go:HelpLink){
 const f=encounter(s)
 if(!f||!f.lastFailure)return
 const {body,dialog,draw}=openEconomy('돌파 방법','earn')
 const hp=f.lastFailure==='hp',i=hp?1:4
 const g=wornPieces(s),better=recommendedGear(s,s.run.pilot)
 const plus=g.find(x=>x&&x.lv<balance.gearCaps[x.rank]&&affordable(s,x,x.lv+1))
 const fuse=g.find(x=>x&&x.rank<balance.gearCaps.length-1&&s.gold>=fusionFee(x.rank)&&catalysts(s,x).length)
 const text=hp?'회복이 따라가기 전에 쓰러졌어요. 최대 체력과 피해 감소를 먼저 올려 보세요.':'제한 시간 동안 보스의 체력을 다 깎지 못했어요. 보스 피해와 공격 속도를 높여 보세요.'
 const action=(link:number,icon:Parameters<typeof lobbyIcon>[0],title:string,reason:string)=>'<button class="eco-sku" data-link="'+link+'">'+lobbyIcon(icon)+'<span><b>'+title+'</b><small>'+reason+'</small></span><strong>›</strong></button>'
 const bill=quote(s.up[i],1,i),guide=economy.walls.learn,target=targetFor(s.run)
 const advise=f.stage.boss&&position(s.run)===s.run.best?'<div class="eco-item"><b>보스 분석 · 피해 +'+bossIntel(s)+'%</b><small>패배 '+s.growth.failures+'회 · '+guide.limit+'%까지 '+guide.perPoint+'패당 +1%, 이후 '+guide.lateEvery+'패당 +1%<br>자리 비운 동안 '+guide.awayHours+'시간마다 +1% (현재 +'+idleIntel(s)+'% / 최대 +'+guide.awayMax+'%)<br>합산 최대 +'+guide.max+'% · 첫 돌파 시 초기화</small></div>':''
 draw('<div class="eco-bill"><small>'+(f.stage.chapter+1)+'-'+f.stage.part+' · '+(f.stage.boss?f.stage.story[1]:'일반 구역')+'</small><h3>'+
  (hp?'체력 소진':'시간 초과')+(f.stage.boss?' · 보스 체력 최저 '+f.lowestHp+'%':'')+'</h3><p>'+text+'</p></div>'+
  (calendar(s).count?action(1,'cup','받지 않은 성장 보상','출석·주간 목표 한 번에 받기'):'')+
  (huntCard(s,'quick').eligible?action(0,'clock','무료 빠른 사냥','추가 자원으로 바로 강화'):'')+
  (bill.n&&bill.price<=s.gold?action(10+i,'bolt',training[i].name+' 강화 가능','1회 '+num(bill.price)+' G · 횟수 선택'):'')+
  (better.gain>0?action(2,'bag','자동 장착 · 기본 전투력 +'+num(better.gain),'가방에 더 강한 장비가 있어요.'):
    plus?action(2,'gear',slots[gear[plus.id].slot]+' 강화 가능',gear[plus.id].name+' +'+plus.lv+' → +'+(plus.lv+1)):
    fuse?action(2,'gear',gear[fuse.id].name+' 합성 가능',grades[fuse.rank+1]+' 승급 재료 보유'):action(2,'bag','장비와 세트 확인','세트 효과와 장비 구성을 바꿔 보세요.'))+
  (target&&activeCuts(s.run)<cutLimit?action(3,'switch','직접 전투로 전원 차단','다음 보스 최대 체력 −'+perCut*cutLimit+'% · 장비와 가속 획득'):'')+
  advise+'<p class="eco-note">창을 닫으면 로비 전투가 이어져요. 자리를 비워도 최고 돌파 기준으로 자원을 모아요.</p>')
 body.querySelectorAll<HTMLButtonElement>('[data-link]').forEach(b=>b.onclick=()=>{
  dialog.close()
  go(Number(b.dataset.link))
 })
}
