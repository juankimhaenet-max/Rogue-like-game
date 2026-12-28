# 네온러시 · Neon Rush

[3단계 이용법과 확장 방법](PHASE3.md) · [개발 및 검사 기록](DEVELOPMENT_PROGRESS.md)

Afterglow.html을 Chrome에서 직접 열거나, 이 폴더에서 pnpm dev를 실행하고 표시되는 주소를 엽니다. 같은 브라우저와 파일 경로 또는 같은 localhost 포트를 유지해야 기존 저장을 계속 사용할 수 있습니다. 일반 저장 ag1과 테스트 저장 agTest는 별개입니다. 기존 3종 강화는 유지하고 새 항목은 0부터 시작합니다.

## 전투

- WASD 또는 방향키로 이동하고 1~4 또는 클릭으로 장비를 고릅니다. ESC로 일시정지 또는 중도 정산, M으로 음향을 전환합니다.
- 50초 생존하면 세라, 2분 30초 생존하면 유리 해구, 최종 보스를 처음 처치하면 노크가 열립니다. 해금은 정산 시 적용됩니다. 출격 편성 화면에서 캐릭터와 스테이지를 선택하세요.
- 세라는 회전 칼날 외에 보석을 회수하는 투척 칼날을 사용합니다. 노크는 방전 코일로 시작하고 공격 대기시간이 15% 짧습니다.
- 유리 해구에는 사격 드론, 더 빠른 적 보충, 강화된 적 체력과 이중 보스 파동이 있습니다. 기본 정산 배율에 35%p가 추가됩니다.
- 무기를 Lv.5까지 강화하고 대응 패시브를 하나 이상 보유한 뒤 1분 40초 이후 출현한 보스의 상자를 수집하세요. 금색 테두리가 진화 가능한 상자입니다. 여러 조합을 갖췄다면 도감 순서로 상자 하나당 한 종이 진화합니다.
- 모든 장비가 최대 레벨이면 체력이 70% 미만일 때 체력 30을, 나머지 경우 골드 15를 자동 지급합니다. 자동 선택은 회복을 우선합니다.

## 테스트와 빌드

메인 화면에서 F2로 테스트 저장을 선택합니다. 출격 후 F2로 패널을 열고 닫습니다. 무적, 자동 이동, 자동 선택을 켜고 ×30을 누르면 시간을 건너뛰지 않고 끝까지 볼 수 있습니다. 분 이동은 장비를 유지하고 적과 드롭을 초기화합니다. 적 500은 고정 부하 모드이며 분 이동으로 해제됩니다.

- Node 22.12 이상 및 pnpm 사용. 새 환경에서 pnpm install 후 pnpm build로 타입 검사와 배포용 dist 빌드를 진행합니다. 단일 HTML 갱신은 node standalone.mjs 입니다.
- node phase2.mjs 는 단일 파일에서 저장 호환성, 편성, 도감과 진화를 확인합니다. node balance.mjs 0 0 은 캐릭터와 스테이지 번호(0부터 시작)를 받아 시드 42로 5분별 수치를 출력합니다.
- localhost 5173에서 Vite 실행 후 node smoke.mjs, node verify.mjs, node bench.mjs 500 순서로 별도 실행합니다. 독립된 Chrome 프로필을 사용합니다. 벤치마크 중에는 소스 변경을 피하세요. 결과는 performance-v3.jsonl에 누적됩니다.
- src/data 아래 weapons, passives, enemies, evolutions, events, waves, trench, unlocks JSON으로 구성합니다. 배열 순서가 장비 및 적 ID입니다. wave의 rate는 초당 보충 수, count는 동시 목표 수, burst는 매분 포위 대형의 목표 비율입니다.
- public/theme.wav는 Sound로 만든 오리지널 연주곡입니다. theme.dat는 후속 편집용이며 배포본에 포함되지 않습니다.


## Windows 설치 파일 보관본

dependencies/win.part0~3은 개발 당시 node_modules를 보관한 분할 압축입니다. 일반 설치는 pnpm install을 권장합니다. 원본 압축을 복원하려면 프로젝트 루트에서 아래 명령을 실행하세요.

    node -e "const f=require('fs');f.writeFileSync('dependencies-win.tar.gz',Buffer.concat([0,1,2,3].map(i=>f.readFileSync('dependencies/win.part'+i))))"

SHA-256 6278AD57C5F1B16BDAECBBA09C103E042A48DE51C0F856AEE1DDA99B089C5CFA

## 네온러시 작전 규칙

5분에 최종 보스가 출현합니다. 보스전 제한은 2분이며, 작전 시간 7분까지 처치하지 못하면 실패로 정산합니다. 레벨 5의 배수마다 전 맵의 경험치 보석을 회수합니다. 보물상자는 직접 획득합니다.

## Google 로그인과 클라우드 진행도

Firebase 프로젝트에 웹 앱을 등록한 뒤 공개 웹 앱 설정에서 apiKey, authDomain, projectId, appId를 복사해 public/firebase-config.json에 입력합니다. 서비스 계정 파일이나 OAuth 클라이언트 비밀은 넣지 않습니다. 콘솔에서 Authentication의 Google 제공자를 활성화하고 Authorized domains에 실제 서비스 도메인과 개발용 localhost를 추가합니다. Cloud Firestore 기본 데이터베이스를 만든 뒤 firestore.rules를 배포합니다. Firebase CLI에 프로젝트 접근 권한이 있다면 firebase deploy --only firestore:rules --project PROJECT_ID로 배포할 수 있습니다. 설정 변경 후 pnpm build로 다시 빌드합니다.

Google 계정 연결은 Vite 또는 배포된 웹 게임에서 사용합니다. 단일 HTML을 직접 열면 게스트로 플레이합니다. 계정 저장에는 영구 진행도만 포함합니다. 게스트와 테스트 저장은 그대로 기기에 남습니다. 같은 계정의 저장이 충돌하면 메인 화면의 계정 · 진행도에서 두 기록을 비교해 선택합니다. 오프라인으로 저장된 변경은 연결 후 동기화 확인을 눌러 재시도할 수 있습니다.

node cloud.test.mjs는 Firebase를 모의 처리해 계정 분리, 재시도와 저장 충돌을 검증합니다. 실제 로그인과 Firestore 배포 검증에는 활성화된 Firebase 프로젝트가 필요합니다.

## Vercel 자동 배포

GitHub의 `juankimhaenet-max/Rogue-like-game` 저장소에서 `main` 브랜치에 푸시하면 Vercel의 `neon-rush` 프로젝트가 [공개 사이트](https://neon-rush-nu-nine.vercel.app/)를 갱신합니다. 다른 브랜치는 미리보기용입니다.

저장소 루트에서 `pnpm install --frozen-lockfile`과 `pnpm run build`를 실행해 검증합니다. 배포에는 Vercel이 해당 커밋에서 빌드한 `dist`를 사용합니다. `dist`에서 CLI로 직접 배포할 필요가 없습니다. Vercel 프로젝트의 Deployments에서 최신 커밋과 배포 상태를 확인할 수 있습니다.
