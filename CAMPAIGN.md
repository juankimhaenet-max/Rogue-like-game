# 네온러시 캠페인 유지보수

## 변경 위치

| 계층 | 파일 | 책임 |
| --- | --- | --- |
| 설정 | src/data/campaign.json, dropTable.json | 챕터명, 스토리, 환생 기준, 등급 경계, 합성 수량, 드롭 확률 |
| 도메인 | src/domain/campaign.ts | 시간과 전투력을 입력받아 스테이지 및 환생 상태 계산. 브라우저와 저장소에 접근하지 않음 |
| 애플리케이션 | src/application/expedition.ts | 방치 누적, 출격 연구, 계정 경험치, 첫 돌파 보상 |
| 표시 | src/presentation/story.ts, story.css | 로비, 챕터 정보, 연구 편성, 환생 확인창 |
| 저장 | src/infrastructure/local.ts, profileCodec.ts, src/cloud.ts | 로컬 변경 감지, 대량 장비 인코딩, 계정별 동기화 |
| 기존 모듈 연결 | src/ui.ts, meta.ts, base.ts, combat.ts | 화면 전환과 타이머, 장비·보상, 장비 화면, 서바이벌 피해 |

기존 전투 엔진은 독립적으로 유지한다. 새 스토리 규칙을 CSS 애니메이션이나 프레임 수에 연결하지 않는다. 자동 전투는 src/domain/encounter.ts에서 1/60초 간격으로 Game.attack과 Circuit의 피격, 상태이상, 회복, 사망 판정을 실행한다. 필요 처치 수를 채우거나 보스 HP를 소진하면 돌파한다. 실패 시 3초 후 재도전한다. 전투 진행 중인 구역은 새로고침 시 처음부터 시작한다. 장착 무기 및 연구 변경 시 현재 전투를 재구성한다. src/presentation/lane.ts는 판정 데이터를 그리며, 챕터별 몬스터와 보스 SVG는 monsters.ts에 있다.

## 서버 전원 차단

출격 시 최고 진도와 현재 구역이 일치하면 같은 난이도에서 아직 이기지 못한 첫 5의 배수 구역에 목표를 고정한다. 예를 들어 이지 10-13의 목표는 이지 10-15다. 이미 깬 구역에서의 파밍은 기존 기록을 유지하며 새 약화를 부여하지 않는다.

- `src/data/powerGrid.json`에서 활성 시각, 예고와 제한 시간, 챕터별 장치·반경·유지 시간·색을 관리한다. `src/domain/powerGrid.ts`가 플레이어 위치와 전투 시간으로 판정한다.
- `src/domain/outage.ts`는 난이도, 보스 번호, 환생 회차, 출격 ID, 한 판 최고 기록을 관리한다. `src/application/sortie.ts`는 신기록을 즉시 반영하고 전체 출격 보상은 정산할 때 한 번만 지급한다.
- `src/domain/encounter.ts`에서 원래 최대 체력에 94%, 88%, 82%를 곱하고 반올림한다. 현재 보스의 약화가 바뀌면 교전을 재구성한다. 재도전이나 재접속으로 감소율이 누적되지 않는다. 돌파 시 해당 약화를 소비한다.
- `src/presentation/guardians.ts`와 `gridArt.ts`에서 보스와 장치 그림을 만든다. `powerField.ts`가 Pixi 전투 연출을, `powerUI.ts`와 `story.ts`가 안내와 결과를 표시한다.

## 챕터 보스 패턴

- `src/data/bossSkills.json`은 각 장의 기술 두 개와 회피 안내, 예고 시간, 피해량, 재사용 주기, 자동전투 타격 시점을 관리한다. 모든 시간은 초 단위다.
- 출격에서는 `src/domain/bossSkills.ts`의 공격 위치와 시각을 피해 판정과 `bossField.ts`의 경고선·이펙트에 함께 사용한다. 중간 보스는 한 번에 한 마리만 시전하며 전원 차단 중에는 새 시전을 보류한다. 최종 보스는 체력 50% 이하에서 다음 시전부터 폭주한다.
- 자동전투는 같은 기술 순서를 유지하고 `LaneSkill`의 타격 시각에 맞춰 피해와 `laneSkill.ts`의 연출을 처리한다. 여러 번 치는 기술은 주기당 피해를 타격 수로 나눈다. 전원 차단의 약화는 최대 체력에 적용된다.
- `node boss-skills.test.mjs`로 판정·기본 속도 회피·폭주·재도전을 확인한다. 빌드 후 `node standalone.mjs`와 `node boss-ui.test.mjs`를 차례로 실행하면 도감과 모바일 전투 화면을 검사한다. 환경 변수 `URL`로 배포 주소, `CHAPTERS`로 장 번호 목록을 지정할 수 있다.

## 저장과 시간

- 기존 V3 데이터를 읽으면 run 기본값을 채우고 V4로 저장한다. 로컬 구형 원본은 키 뒤에 .pre4를 붙여 보관한다. 구버전 클라이언트로 V4를 덮어쓰지 않는다.
- 가방 200개 이상이면 배열로 압축한다. UID, 잠금, 신규 여부가 유지된다. 화면에서만 동일한 미강화 여분을 묶는다.
- 로비에서만 자동 돌파한다. 다른 메뉴와 수동 전투에서는 자동 돌파하지 않는다. 재접속 시 최대 12시간의 70%를 생산 시간에 더한다. 오프라인에는 구역을 돌파하지 않는다.
- 현재 시간은 클라이언트 시계다. 같은 시간 중복과 역행은 방지하지만 임의의 미래 시각은 서버 검증이 필요하다. 경쟁 보상을 도입하기 전에 서버 정산으로 전환한다.
- 자동 저장은 30초 또는 보스 돌파 시점이다. 강화와 환생은 즉시 저장한다.

## 검증

- `node power-grid.test.mjs`로 900개 경로와 이지 챕터별 전체 출격을 검사한다. `node outage.test.mjs`로 5개 난이도의 목표, 저장, 정산, 재도전, 환생을 검사한다.
- 빌드와 단일 HTML 갱신 후 `node power-ui.test.mjs`로 모바일 터치, 일시정지, 재접속, 네 가지 화면 크기를 확인한다. `node power-bench.mjs`는 전원 활성 중 적 500마리의 렌더링을 측정한다. 두 스크립트 모두 URL 환경변수를 지원한다.
- F2 테스트 모드에서 출격 후 ‘다음 전원’을 누르면 다음 장치가 즉시 열린다. 모바일에서는 설정에서 테스트 모드로 전환할 수 있다.

- pnpm build로 타입 검사와 Vite 빌드를 실행한다. node standalone.mjs로 오프라인 버전을 갱신한다.
- node encounter.test.mjs로 여섯 무기, 연구 스킬, 장비와 무피해 시간 초과를 확인한다. node campaign.test.mjs는 구버전 저장, 300구역 돌파, 보상 경계, 장비 합성, 환생과 모바일 화면을 검사한다. 고전투력 테스트 계정을 사용하므로 자연 성장 속도 검증은 별도다.
- node check3.mjs, node ui3.mjs, node touch3.mjs, node equipment.test.mjs, node vault.test.mjs, node rewards.test.mjs로 기존 기능을 점검한다.
- node cloud.test.mjs와 개발 서버 실행 후 node cloud-ui.test.mjs는 모의 계정만 사용한다.
