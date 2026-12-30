import {grades,colors,dropTable,balance,type Profile} from '../meta'
import tuning from '../data/sortieBoss.json'
import {rules} from '../domain/campaign'
import {scrollGuide} from './slotForge'
import {legend} from './gearMarks'
import {openDetail} from './dock'

export function gearGuide(s:Profile){
 const dialog=document.createElement('dialog'),table=dropTable.mythic
 const pct=(n:number)=>Number((100*n).toFixed(5))+'%'
 const needed=table.power-s.run.peak
 dialog.className='gear-inspect rank-guide'
 dialog.innerHTML='<h3>장비 등급 · 합성표</h3><p>같은 부위와 등급의 장비 2개를 합치면 기준 장비가 한 등급 올라가요. 이름과 세트는 달라도 돼요. 비용은 없어요.</p><p>부위 강화에는 골드, 다이아, 해당 부위 스크롤이 모두 필요해요. 장비를 바꾸거나 분해해도 강화가 남아요.</p>'+legend()+'<p>최고 기본 전투력 '+s.run.peak.toLocaleString('ko-KR')+'<br><b>'+(needed>0?'신화 드롭 해금까지 '+needed.toLocaleString('ko-KR'):'신화 드롭 해금')+' · 기준 '+table.power.toLocaleString('ko-KR')+'</b></p>'+
  '<div class="drop-odds"><div>일반 · 정예<b>'+pct(table.normal)+'</b></div><div>중간 · 최종 보스<b>'+pct(table.boss)+'</b></div></div>'+
  '<p><b>로비 · 장비 강화 피해</b><br>착용 중인 장비의 강화 합계로 계산해요. 처음 5단계는 단계당 +4%, 6~40단계는 +0.5%, 이후 +0.075%예요.</p>'+
  '<p><b>전투 · 최종 보스 피해</b><br>장착한 각 부위가 +'+tuning.openingLevels+'까지 강화당 +'+tuning.firstPercent+'%, 이후 +'+tuning.laterPercent+'%씩 줘요. 전투 추가 피해와 별도로 적용돼요. 평균 강화는 빈 부위도 +0으로 계산해요.</p>'+
  '<p>로비 전투력에는 환생과 고유 무기, 자동 스킬 보정이 더해져요. 드롭 기준은 이 보정을 뺀 최고 기본 전투력이에요.</p>'+
  '<p>전투와 실시간 로비 사냥에서 한 마리 처치할 때마다 한 번 추첨해요. 획득한 신화는 자동으로 잠겨요.</p>'+
  '<p>상자와 방치 보상은 전설까지예요. 전투 정산 시 영웅 이하 장비는 '+pct(dropTable.manualUpgrade)+' 확률로 한 등급 높아져요.</p>'+
  '<div class="rank-ladder"><div>등급</div><div>강화</div><div>같은 부위 장비</div><div>소모</div>'+
  grades.map((name,i)=>'<span style="color:'+colors[i]+'">'+name+'</span><span>+'+balance.gearCaps[i]+'</span><span>'+(i?grades[i-1]+' ×'+rules.fusion[i-1]:'기본')+'</span><span>'+(i?rules.fusion[i-1]-1+'개':'–')+'</span>').join('')+'</div>'+
  '<p>수량에는 기준 장비가 포함돼요. 기준 장비의 세트와 착용 상태를 유지해요. 초월부터는 합성으로만 만들 수 있어요.</p>'+scrollGuide(s)
 const close=document.createElement('button');close.textContent='닫기';close.onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove();dialog.append(close);document.body.append(dialog);openDetail(dialog)
 return 'exit'
}
