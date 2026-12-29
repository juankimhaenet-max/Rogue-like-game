# 네온러시 · Neon Rush

[3단계 이용법과 확장 방법](PHASE3.md) · [개발 및 검사 기록](DEVELOPMENT_PROGRESS.md)

Afterglow.html을 Chrome에서 직접 열거나, 이 폴더에서 pnpm dev를 실행하고 표시되는 주소를 엽니다. 같은 브라우저와 파일 경로 또는 같은 localhost 포트를 유지해야 기존 저장을 계속 사용할 수 있습니다. 일반 저장 ag1과 테스트 저장 agTest는 별개입니다. 기존 3종 강화는 유지하고 새 항목은 0부터 시작합니다.

## 첫 실행

처음에는 타이틀 화면에서 **Google로 로그인** 또는 **게스트로 시작**을 선택합니다. 게스트는 현재 브라우저에 저장됩니다. 나중에 설정의 **Google 계정 연결**에서 진행도를 옮길 수 있습니다. Google 로그인은 웹에서 지원합니다. 로컬 파일로 열면 게스트로 플레이할 수 있습니다.

## 전투

- 메인 화면 왼쪽 위의 대원 초상화나 **장비** 메뉴에서 대원을 선택합니다. 하단 중앙의 **시작**을 누르면 현재 자동 전투 구역에 맞춰 출격합니다.
- 구역 이름을 누르면 지도가 열립니다. **자동 전투** 줄을 누르면 스킬을 편성할 수 있습니다. **영구 강화**에서 ×1, ×10, ×100으로 강화 횟수를 정합니다. 아래 화살표가 보이면 강화 목록을 위로 밀어 나머지 항목을 확인하세요.
- 메인 화면 왼쪽 위의 책 아이콘에서 **적과 보스**를 열고 기술을 누르면 일반·폭주 패턴을 연습할 수 있습니다. 출격 최종 보스는 체력이 절반 이하가 되면 다음 기술부터 폭주합니다. 연습 결과는 진행도에 영향을 주지 않습니다.
- 드래그, WASD 또는 방향키로 이동하면 자동으로 공격합니다. 무기와 패시브는 적에게서 얻고, 레벨업 때 무기와 스킬을 번갈아 강화합니다. 출격 최대 레벨은 3입니다.
- 전투 시작 후 0분 45초, 2분 15초, 3분 45초에 서버 전원이 열립니다. 10초 전부터 전선과 목표가 보입니다. 18초 안에 장치마다 다른 이동 조건을 만족하면 체력 20%를 회복하고 35골드를 받습니다.
- 최고 진도에서 출격하면 다음 자동전투 보스의 최대 체력을 한 판 최고 차단 수에 따라 6%, 12%, 18% 줄입니다. 사망하거나 정산 후 종료해도 유지되며 해당 보스를 격파하거나 환생하면 사라집니다.
- 메인 전투 화면 하단의 전원 표시를 누르면 목표 보스와 챕터별 차단법을 확인할 수 있습니다. 일시정지 버튼 또는 Esc로 전투를 멈추고 중도 정산할 수 있습니다.

## 테스트와 빌드

메인 화면에서 F2로 테스트 저장을 선택합니다. 출격 후 F2로 패널을 열고 닫습니다. 무적, 자동 이동, 자동 선택을 켜고 ×30을 누르면 시간을 건너뛰지 않고 끝까지 볼 수 있습니다. 분 이동은 장비를 유지하고 적과 드롭을 초기화합니다. 적 500은 고정 부하 모드이며 분 이동으로 해제됩니다.

- Node 22.12 이상 및 pnpm 사용. 새 환경에서 pnpm install 후 pnpm build로 타입 검사와 배포용 dist 빌드를 진행합니다. 단일 HTML 갱신은 node standalone.mjs 입니다.
- `node lobby-ui.test.mjs`로 게스트 입장, 대원 초상화, 버튼 터치 영역과 강화 목록을 확인합니다. 화면 크기와 상하 안전 영역을 바꿔 13가지 배치를 검사합니다.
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
