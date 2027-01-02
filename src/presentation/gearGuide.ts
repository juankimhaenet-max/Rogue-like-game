import {dropWeights,fusionFee} from '../domain/economy'
import {grades,colors,dropTable,balance,type Profile} from '../meta'
import tuning from '../data/sortieBoss.json'
import {rules} from '../domain/campaign'
import {scrollGuide} from './slotForge'
import {bossRules} from '../domain/sortieBoss'
import {legend,gearRanks} from './gearMarks'
import {openDetail} from './dock'

const pct=(n:number)=>Number((100*n).toFixed(5))+'%'

export function gearRankPage(s:Profile){
 const table=dropTable.mythic,needed=table.power-s.run.peak
 return `<div class="grade-guide rank-guide">
  <table class="grade-table">
   <caption>장비 등급표</caption>
   <thead><tr><th>등급</th><th>강화 한도</th><th>합성 재료</th></tr></thead>
   <tbody>${grades.map((name,i)=>`<tr style="--grade:${colors[i]}">
    <th scope="row"><i>${gearRanks[i]}</i>${name}</th><td>+${balance.gearCaps[i]}</td>
    <td>${i?gearRanks[i-1]+' × '+rules.fusion[i-1]+(fusionFee(i-1)?' · '+fusionFee(i-1).toLocaleString('ko-KR')+' G':''):'기본 장비'}</td></tr>`).join('')}</tbody>
  </table>
  <p><b>전투 스킬</b> · 장비와 같은 C → R → SR → SSR → L 등급을 써요. 공용 뽑기는 R부터 L까지 나와요. 카드의 Lv.1~3은 이번 전투에서 올린 강화 단계예요.</p>
  <p><b>대원 스타일</b> · 착용 중인 장비의 최저 등급에 따라 의상과 표정, 고유 무기의 모습이 함께 바뀌어요. 빈 부위는 제외하고, 모두 벗으면 C로 돌아가요. 전설 장비의 의상 표시는 LR이에요.</p>
  <p>같은 부위와 등급의 장비 2개를 합치면 기준 장비가 한 등급 올라요. 이름과 세트는 달라도 돼요. 초월부터는 합성으로만 얻을 수 있어요.</p>
  ${rules.difficulties.map(({name,bossGear:g})=>g?`<p><b>${name} 로비 보스</b> · ${grades[g.minRank]} 이상 장비를 한 부위 착용할 때마다 주는 피해가 ${g.damage}% 오르고 보스 공격력이 ${g.guard}% 줄어요. 다른 세트를 섞어도 적용돼요.</p>`:'').join('')}
  <table class="grade-table"><caption>승급 추첨 전 장비 분포 · ${s.run.best}구역</caption><thead><tr><th>상자</th><th>로비·방치</th><th>전투</th></tr></thead><tbody>
   ${dropWeights(s.run.best).map((v,i)=>`<tr><th>${grades[i]}</th><td>${pct(v)}</td><td>${pct(dropWeights(s.run.best,true)[i])}</td></tr>`).join('')}</tbody></table>
  <div class="mythic-progress"><strong>신화 드롭 ${needed>0?'해금까지 '+needed.toLocaleString('ko-KR'):'해금 완료'}</strong>
   <progress max="${table.power}" value="${Math.min(s.run.peak,table.power)}" aria-label="신화 드롭 해금 진행도"></progress>
   최고 기본 전투력 ${s.run.peak.toLocaleString('ko-KR')} / ${table.power.toLocaleString('ko-KR')}
  </div>
  <div class="drop-odds"><div>일반 · 정예<b>${pct(table.normal)}</b></div><div>중간 · 최종 보스<b>${pct(table.boss)}</b></div></div>
  <p>전투와 실시간 로비 사냥에서 적을 처치할 때마다 한 번 추첨해요. 획득한 신화는 자동으로 잠겨요. 해금에는 환생, 고유 무기, 자동 스킬 보정을 제외한 최고 기본 전투력을 써요.</p>
  <p>고급 장비 뽑기는 해금된 세트에서 SR~L만 나와요. 상자와 방치 보상도 전설까지예요. 전투 정산 시 영웅 이하 장비는 ${pct(dropTable.manualUpgrade)} 확률로 한 등급 높아져요.</p>
  ${legend()}
 </div>`
}

export function gearGuide(s:Profile){
 const dialog=document.createElement('dialog'),boss=bossRules(s)
 dialog.className='gear-inspect tune-guide'
 dialog.innerHTML=`<h3>장비 튜닝 안내</h3>
  <p>평균 강화 +${Number(boss.average.toFixed(1))} · 권장 +${boss.recommended} · 최종 보스 피해 +${boss.percent}%</p>
  <p><b>강화</b> · 골드와 다이아, 해당 부위 스크롤로 한 단계씩 올려요. 장비를 교체하거나 분해해도 부위 강화는 남아요.</p>
  <p><b>합성</b> · 같은 부위와 등급의 장비 2개로 한 단계 승급해요. 기준 장비의 이름과 세트, 착용 상태가 유지돼요.</p>
  <p><b>일괄 합성</b> · 부위마다 원하는 등급의 장비를 고르고 목표를 적용하면 다음에도 유지돼요. 같은 카드를 다시 누르면 선택이 풀려요. 빈 부위와 달성한 부위는 건너뛰어요.</p>
  <p>작업 목록에서 장비를 누르면 한 쌍씩 빠져요. 결과는 다음 합성부터 사용할 수 있어요.</p>
  <p><b>일괄 분해</b> · 선택한 등급까지 모두 포함해요. SR 이하를 고르면 C, R, SR을 분해해요. 착용 중이거나 잠긴 장비는 합성 재료와 분해 대상에서 제외돼요.</p>
  ${scrollGuide(s)}
  <p><b>로비 강화 피해</b> · 착용 장비의 강화 합계로 계산해요. 처음 5단계는 단계당 +4%, 6~40단계는 +0.5%, 이후 +0.075%예요.</p>
  <p><b>최종 보스 피해</b> · 부위마다 +${tuning.openingLevels}까지 강화당 +${tuning.firstPercent}%, 이후 +${tuning.laterPercent}%예요. 전투 추가 피해와 별도로 적용돼요. 평균 강화는 빈 부위도 +0으로 계산해요.</p>`
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 return 'exit'
}
