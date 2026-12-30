# 네온러시 랭킹

로비 전투 영역 왼쪽 위 **랭킹**을 누르면 세 종목을 볼 수 있습니다. Google로 로그인한 플레이어는 전 서버 상위 100명과 내 순위를 보고, 각 기록을 눌러 대원과 세 종목 기록을 함께 확인할 수 있습니다. 진행도·전투력·전투 승리와 주간 검증전은 조회가 성공하면 항상 100칸을 표시합니다. 기록이 없는 자리는 `-`로 표시하고 선택할 수 없습니다. 상단의 끝·처음 버튼으로 양 끝을 오갑니다. 게스트와 테스트 모드는 서버 순위표를 조회하지 않습니다.

| 종목 | 기준 | 기록이 생기는 시점 |
| --- | --- | --- |
| 진행도 | 전체 난이도에서 가장 멀리 돌파한 구역 | 로비에서 첫 구역 돌파 |
| 전투력 | 일시 효과를 제외한 최고 기본 전투력 | 첫 구역 돌파 또는 직접 전투 결과 저장 후 |
| 전투 승리 | 직접 전투에서 최종 보스를 처치한 누적 횟수 | 첫 승리 이후. 주간 서버와 로비 자동전투는 제외 |

종목별 기록이 0이면 해당 표에 오르지 않습니다. 환생이나 이전 구역 재도전은 최고 기록에 영향을 주지 않습니다. 동점은 공동 순위로 집계해 1위, 1위, 3위로 이어집니다. 100명 밖에 있어도 내 기록보다 높은 사람 수를 세어 하단에 순위를 표시합니다. 내 순위 아래에는 한 단계 높은 **표시된 기록**까지의 차이가 나옵니다. 상위 100명 밖에 있으면 100명 중 가장 가까운 높은 기록을 목표로 삼습니다.

같은 메뉴에서 종목별 조회 결과를 30초간 재사용합니다. 새로고침 버튼으로 다시 조회할 수 있습니다. 동기화가 끝나기 전에는 내 최신 기록이 보이지 않을 수 있습니다. 게스트와 테스트 모드에서는 기기 기록을 확인합니다. 게스트 진행도를 계정으로 가져온 경우 그 계정으로 등록됩니다.

## 계정 정보와 운영

- `neonRushProgress/{uid}`는 소유자 본인만 읽고 씁니다. 기존 `revision`과 `payload`를 유지하고, 랭킹 대상이면 비교용 `rank`를 추가합니다. 기존 두 필드로 저장한 버전과 호환됩니다.
- `neonRushRanks/{cardId}`는 Google 인증 이용자가 조회합니다. 최고 구역, 최고 기본 전투력, 승수, 전투 횟수, 선택 대원 번호까지 정수 5개만 저장합니다. 원본 UID, 이메일, 계정 이름, 개인 닉네임, 진행도 본문은 포함하지 않습니다. 카드 키는 별도 접두어와 UID로부터 얻은 SHA-256 값입니다. 표시용 별칭은 이 키의 일부로 만들어지므로 계정을 인증하는 수단으로 사용할 수 없습니다.
- 게임은 진행도 저장과 순위 갱신을 같은 트랜잭션에서 수행합니다. 기록이 같으면 순위 쓰기를 생략합니다. 구버전 권한이 갱신을 거절할 때는 진행도를 먼저 보존하고 다음 저장 때 다시 등록합니다. 진행도 자체를 교체하면 새 진행도를 기준으로 순위가 변경됩니다.
- 초기 등록에서는 기존 계정의 저장을 게임과 같은 방식으로 변환한 후 실제로 플레이한 계정의 누락된 카드만 생성했습니다. 원본 저장은 수정하지 않았습니다. 테스트용 참가자는 운영 서버에 등록하지 않습니다.
- 규칙은 소유자와 저장 버전, 수치 범위, 같은 트랜잭션의 값 일치를 검사합니다. 변조된 클라이언트가 작성한 허위 전투 결과를 판별할 수는 없습니다. 이 세 종목은 참고용이며 보상을 지급하지 않습니다.

## 주간 검증전

- Google로 연결한 계정은 같은 주차에 같은 대원과 장비로 90초간 도전합니다. 게임이 끝나면 이동 입력을 서버에 보냅니다. 기존 계정 성장이나 전투 보상에는 영향을 주지 않습니다.
- 서버는 시작 시점과 주차를 확인하고 5,400프레임을 다시 계산합니다. 서버의 서명이 확인된 최고점만 해당 주차 상위 100명에 포함합니다. 통신 오류가 나면 해당 계정에서 재시도할 수 있습니다. 제출은 같은 주에 시작한 지 24시간 이내에 가능합니다.
- `neonRushLeague`에는 익명 카드 키별로 주차를 포함한 정렬값과 검증값만 저장합니다. 입력은 순위표에 남기지 않습니다. 입력 재현만으로 사람이 직접 플레이했는지는 판별할 수 없습니다. 검증전도 보상을 지급하지 않습니다.
- 빌드 시 `node build-league.mjs`로 서버용 시뮬레이션을 묶습니다. Vercel의 서버 환경에 `NEONRUSH_LEAGUE_KEY`가 필요합니다. 키를 브라우저에 넣지 마세요. 키를 바꾸면 기존 서명도 무효화됩니다. 정적 파일만으로는 검증 API를 실행할 수 없습니다.
- 서버 요청은 [Firestore REST 인증](https://firebase.google.com/docs/firestore/use-rest-api)에 따라 로그인한 계정의 권한을 사용합니다. [Vercel 환경 변수 관리](https://vercel.com/docs/cli/env)에서 키를 관리합니다.

## 테스트 재현

Chrome과 프로젝트 의존성, 로컬 Java 및 Firestore 에뮬레이터를 사용합니다. 브라우저가 웹 SDK를 받을 수 있어야 합니다. 각각 별도 터미널에서 아래 명령을 실행합니다. 두 번째 명령의 JAR 경로는 설치 위치에 맞게 지정합니다.

```sh
pnpm exec vite --host 127.0.0.1 --port 5268 --strictPort
java -jar cloud-firestore-emulator-v1.23.0.jar --project_id demo-neon-ranking --host 127.0.0.1 --port 9097 --rules firestore.rules --database-edition standard
pnpm run test:rankings
```

- `ranking-ui.test.mjs`는 게스트, 계정 연결, 저장 재시도, 1명과 다인 화면, 공동 100위, 121위, 느린 응답, 오프라인, 모바일 화면 크기와 테스트 모드 격리를 검증합니다.
- `ranking-emulator.test.mjs`는 Google 선택창을 모의 처리하고 실제 Firestore 웹 SDK를 로컬 에뮬레이터에 연결합니다. 계정 간 읽기, 구버전 저장, 순위 초기화, 게스트 가져오기와 세 종목을 검증합니다. 잘못된 소유자, 필드, 범위, 버전, 동시 저장 등 23가지 거부 사례를 확인합니다.

- `league-emulator.test.mjs`는 서버 재계산, 계정과 주차 확인, 동시 제출 및 중복 제출 처리를 로컬 에뮬레이터에서 검사합니다.

## 참고

종목별 기록을 한 화면에서 전환하는 방식은 [세븐나이츠 키우기](https://forum.netmarble.com/SevenKnightsidle/view/117/156735), 상위권과 내 순위를 함께 확인하는 방식은 [세븐나이츠 리버스](https://forum.netmarble.com/sk_rebirth_gl/view/11/8019)를 참고했습니다. 진행도와 순위를 함께 검사하는 방법은 [Firestore 보안 규칙](https://firebase.google.com/docs/firestore/security/rules-conditions)과 [집계 쿼리](https://firebase.google.com/docs/firestore/query-data/aggregation-queries)를 따릅니다.

> I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for owner-only save access and authenticated leaderboard updates by checking Google authentication, the five-field schema, and matching save revisions. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.
