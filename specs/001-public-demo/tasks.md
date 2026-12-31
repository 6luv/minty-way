---
description: "공개 데모와 조회 서비스 작업 목록"
---

# Tasks: 공개 데모와 조회 서비스

**Input**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md), [openapi.yaml](contracts/openapi.yaml), [research.md](research.md), [quickstart.md](quickstart.md)

**Tests**: 헌장 III에 따라 API는 테스트를 먼저 쓰고 **실패를 확인한 뒤** 구현한다. 화면은 테스트 도구를 추가하지 않고 단계마다 브라우저에서 확인한다.

**표기**: `[P]`는 다른 파일이라 같이 할 수 있는 작업, `[US1]`은 명세의 사용자 이야기 번호다. 경로는 저장소 루트 기준이다.

**순서**: 이야기 1~3은 우선순위가 모두 P1이다. 이야기 3이 같은 화면의 거래 코드를 먼저 걷어내므로 3 → 1 → 2 순서로 한다.

---

## Phase 1: 준비

- [X] T001 `api/package.json`, `api/tsconfig.json`, `api/vitest.config.ts`를 만들고 의존성 설치. 스크립트는 `dev`, `test`, `typecheck`, `db:generate`, `db:seed`, `deploy`
- [X] T002 [P] `api/wrangler.jsonc`와 `api/.dev.vars.example` 작성. DB 주소는 이름만 적고, 루트 `.gitignore`에 `.dev.vars`와 `.wrangler` 추가
- [X] T003 [P] `vite/vite.config.ts`에 로컬 `/api` 요청을 API 서버로 전달하는 설정 추가

---

## Phase 2: API 기반

**모든 조회 API(US1, US2, US4)에 필요하다. 거래 제거(US3)는 이 단계를 기다리지 않아도 된다.**

### 테스트

- [X] T004 [P] `api/tests/schema.test.ts`: 잘못된 주소, 음수, 뒤바뀐 일정, 나누어떨어지지 않는 금액, 중복 런치패드가 거부되는지 확인
- [X] T005 [P] `api/tests/demo-schedule.test.ts`: 1년 뒤에도 구독, 티켓 구매, 종료 단계가 유지되고, 같은 날에는 일정이 바뀌지 않는지 확인
- [X] T006 [P] `api/tests/seed.test.ts`: 보유량 합과 총 발행량, 판매 수량, 2일 이상 이어지는 단계, 샘플 지갑의 소유·보유 토큰이 data-model.md와 같은지 확인
- [X] T007 [P] `api/tests/errors.test.ts`: 없는 경로는 404, 조회가 아닌 요청은 405, DB 오류는 원인을 숨긴 500인지 확인

### 구현

- [X] T008 `api/src/db/schema.ts`에 `tokens`와 `token_holders` 작성. 제약은 data-model.md의 `tokens.address`, `tokens.name`, `tokens.symbol`, `tokens.image_url`, `tokens.decimals`, `tokens.total_supply`, `tokens.kind`, `tokens.owner_address`, `tokens.is_mintable`, `tokens.is_burnable`, `tokens.is_freezable`, `tokens.is_blacklistable`, `tokens.is_recoverable`, `tokens.is_owner_changeable`, `tokens.created_at`, `token_holders.token_address`, `token_holders.holder_address`, `token_holders.balance`를 따름
- [X] T009 `api/src/db/schema.ts`에 `launchpads`와 `social_links` 추가. 제약은 data-model.md의 `launchpads.token_address`, `launchpads.description`, `launchpads.image_url`, `launchpads.token_pool`, `launchpads.target_amount_wei`, `launchpads.winning_tickets`, `launchpads.subscriber_count`, `launchpads.subscription_start_at`, `launchpads.subscription_end_at`, `launchpads.ticket_start_at`, `launchpads.ticket_end_at`, `launchpads.lottery_start_at`, `launchpads.lottery_end_at`, `launchpads.redemption_at`, `launchpads.demo_phase`, `launchpads.created_at`, `social_links.token_address`, `social_links.type`, `social_links.url`을 따름
- [X] T010 `api/drizzle/`에 테이블 생성 SQL을 만들고 T004 통과 확인
- [X] T011 [P] `api/src/demo-schedule.ts`에 샘플 일정 계산 구현, T005 통과 확인
- [X] T012 `api/src/db/seed.ts`에 토큰 6개, 런치패드 4개, 보유자, 소셜 링크 작성. 여러 번 실행해도 결과가 같아야 함. T006 통과 확인
- [X] T013 [P] `api/src/schemas.ts`에 공통 형식(주소, 정수 문자열, 검색어, 오류) 정의
- [X] T014 `api/src/app.ts`에 `createApp(db)`, 오류 응답, 성공 응답 60초 캐시 구현. T007 통과 확인
- [X] T015 `api/src/dev.ts`(PGlite)와 `api/src/worker.ts`(Neon) 시작점 작성

**확인**: 테스트가 모두 통과하고, `npm --prefix api run dev`로 서버가 켜진다.

---

## Phase 3: 이야기 3 - 안전하게 데모 체험하기 (P1)

**목표**: 거래 코드를 없애고, 샘플 지갑과 본인 지갑 중 하나를 골라 연결한다.

**독립 확인**: 두 지갑을 차례로 연결하고 거래 버튼을 모두 눌러도 승인 창이 뜨지 않는다.

- [X] T016 [P] [US3] `vite/src/hooks/useDemoNotice.ts`에 공통 데모 안내 작성. 기존 `useToastNotification` 사용
- [X] T017 [P] [US3] `vite/src/lib/wallet.ts`에 샘플 지갑 주소와 포인트, 본인 지갑 주소 조회 작성. 허용하는 요청은 `eth_requestAccounts`와 `eth_accounts`뿐
- [X] T018 [US3] `vite/src/components/WalletConnectModal.tsx`에 지갑 선택 창 작성. 지갑 프로그램이 없거나 거절하면 이유를 안내하고 다시 고를 수 있게 함
- [X] T019 [US3] `vite/src/components/Layout.tsx`, `Header.tsx`, `HeaderMenu.tsx`에서 `signer`를 지갑 종류와 주소로 교체. 연결한 지갑 종류와 데모 표시를 보여주고, 포인트는 샘플 지갑에서만 표시. 고른 종류만 브라우저에 기억
- [X] T020 [P] [US3] `vite/src/pages/Multi.tsx`에서 네트워크 변경과 전송 코드 제거. 입력과 파일 검사는 유지하고 전송은 데모 안내로 변경
- [X] T021 [P] [US3] `vite/src/pages/Permissions.tsx`에서 권한 부여, 제거, 포기, 토큰 관리 실행을 데모 안내로 변경
- [X] T022 [P] [US3] `vite/src/pages/CreateToken.tsx`와 `vite/src/components/CreateTokenModal.tsx`에서 배포와 브라우저 저장 제거. 입력 검사 후 데모 안내
- [X] T023 [P] [US3] `vite/src/components/CreateLaunchpadModal.tsx`와 `SocialLinkEditModal.tsx`에서 배포와 브라우저 저장 제거. 입력 검사 후 데모 안내
- [X] T024 [US3] `vite/src/pages/LaunchpadDetail.tsx`에서 구독과 티켓 구매를 데모 안내로 변경. 자동 추첨과 분배 실행, 토큰 받기와 환불 버튼 제거. 지갑 연결 여부와 관계없이 같은 안내
- [X] T025 [US3] `vite/src/pages/MyPage.tsx`와 `TokenDetail.tsx`에서 블록체인과 Moralis 조회 제거. 마이페이지는 연결 전 안내와 본인 지갑 안내까지 완성. 보유자와 소유자 정보는 이야기 2에서 API로 채움
- [X] T026 [US3] 쓰는 곳이 없음을 확인한 뒤 `vite/src/scripts/`, `vite/src/lib/moralis.ts`, `contractAddresses.ts`, `multiContractAbi.json` 삭제. `vite/package.json`에서 `moralis` 제거
- [X] T027 [US3] quickstart.md 6번과 13번 확인. `window.ethereum` 요청을 기록해 주소 조회 외 0건인지 확인

**확인**: 거래 코드가 빌드 결과에 없다. 이 단계만으로도 실제 송금 위험은 사라진다.

---

## Phase 4: 이야기 1 - 런치패드 둘러보기 (P1)

**목표**: 어느 브라우저에서나 같은 런치패드 목록과 상세가 보인다.

**독립 확인**: 시크릿 창에서 상세 주소를 바로 열고 새로고침해도 내용이 유지된다.

### 테스트

- [X] T028 [US1] `api/tests/launchpads.test.ts`: 목록, 이름과 심볼 검색, 결과 없음, `%` 검색, 100자 초과, 상세와 가격 계산, 대소문자가 다른 주소, 없는 주소 404, 잘못된 주소 400 확인

### 구현

- [X] T029 [US1] `api/src/schemas.ts`와 `api/src/db/queries.ts`에 런치패드 응답 정의와 조회 추가
- [X] T030 [US1] `api/src/routes/launchpads.ts`에 목록과 상세 조회 구현. T028 통과 확인
- [X] T031 [P] [US1] `vite/src/api/client.ts`와 `types.ts`에 API 호출, 오류 구분, 응답 타입 작성
- [X] T032 [P] [US1] `vite/src/components/StatusMessage.tsx`에 불러오는 중, 결과 없음, 오류와 다시 시도 안내 작성
- [X] T033 [P] [US1] `vite/public/samples/`에 가상 토큰 6개의 SVG 추가. 이미지가 없거나 깨지면 `coin.png`를 쓰는 `vite/src/components/TokenImage.tsx` 작성
- [X] T034 [US1] `vite/src/hooks/useLaunchpadTimer.ts`가 API 일정을 받도록 변경. 마지막 단계는 "종료"로 표시
- [X] T035 [US1] `vite/src/pages/Launchpad.tsx`와 `components/SearchLaunch.tsx`, `LaunchpadTimerText.tsx`를 API에 연결. 검색 결과가 없으면 안내
- [X] T036 [US1] `vite/src/pages/LaunchpadDetail.tsx`가 URL의 주소로 조회하도록 변경. 금액은 `BigInt`로 처리하고, 없는 주소와 잘못된 주소를 구분해 안내
- [X] T037 [US1] quickstart.md 1, 5, 8번을 런치패드 화면에서 확인

**확인**: 이야기 3과 1이 끝나면 처음으로 보여줄 수 있는 상태가 된다.

---

## Phase 5: 이야기 2 - 토큰 둘러보기 (P1)

**목표**: 토큰을 검색하고 상세를 바로 열 수 있다. 샘플 지갑의 보유 토큰도 보인다.

**독립 확인**: 상단 검색으로 상세에 들어가 새로고침해도 내용이 유지된다.

### 테스트

- [X] T038 [P] [US2] `api/tests/tokens.test.ts`: 목록, 이름·심볼·주소 검색, 결과 없음, 상세의 보유자 순서와 비율, `hasLaunchpad`, 대소문자가 다른 주소, 404와 400 확인
- [X] T039 [P] [US2] `api/tests/wallets.test.ts`: 샘플 지갑의 토큰 4개와 수량, 보유 토큰이 없는 주소는 빈 목록, 잘못된 주소는 400 확인. `vite/src/lib/wallet.ts`의 샘플 지갑 주소가 샘플 데이터와 같은지도 확인

### 구현

- [X] T040 [US2] `api/src/schemas.ts`와 `api/src/db/queries.ts`에 토큰과 지갑 응답 정의, 조회 추가
- [X] T041 [US2] `api/src/routes/tokens.ts`에 목록과 상세 조회 구현. T038 통과 확인
- [X] T042 [US2] `api/src/routes/wallets.ts`에 보유 토큰 조회 구현. T039 통과 확인
- [X] T043 [US2] `vite/src/components/Header.tsx`와 `SearchNav.tsx`의 검색을 API에 연결. 입력이 멈춘 뒤 요청하고, 결과가 없으면 안내
- [X] T044 [P] [US2] `vite/src/pages/Permissions.tsx`와 `components/Search.tsx`를 API에 연결. 지갑 없이도 샘플 토큰 목록 표시
- [X] T045 [US2] `vite/src/pages/TokenDetail.tsx`와 `components/HolderPieChart.tsx`가 URL의 주소로 조회하도록 변경. 런치패드 생성 버튼은 샘플 지갑이 소유한 토큰에서만 표시. 블록 탐색기 링크는 데모 안내로, 보유자 추이 차트는 "예시"로 표시
- [X] T046 [P] [US2] `vite/src/pages/Home.tsx`와 `components/NewTokenCard.tsx`를 API에 연결. 이미지 경로를 `/token_create.webp`와 `/token_create2.webp`로 수정
- [X] T047 [US2] `vite/src/pages/MyPage.tsx`와 `components/SearchMy.tsx`에서 샘플 지갑의 토큰을 API로 표시. 본인 지갑 주소는 API로 보내지 않음
- [X] T048 [US2] quickstart.md 3, 4, 5, 7, 11, 12번 확인

**확인**: 화면 8개가 모두 API 데이터로 동작한다.

---

## Phase 6: 이야기 4 - API 문서에서 직접 요청하기 (P2)

**목표**: `/api/docs`에서 다섯 가지 조회를 실행한다.

**독립 확인**: 로그인 없이 문서를 열고 다섯 가지 조회를 실행한다.

- [X] T049 [US4] `api/tests/contract.test.ts`: 생성된 문서의 경로, 상태 코드, 필드가 `contracts/openapi.yaml`과 같고, 실제 응답이 문서 형식에 맞는지 확인
- [X] T050 [US4] `api/src/app.ts`에 `/api/openapi.json`과 `/api/docs` 추가. 한국어 설명과 예시 포함. T049 통과 확인
- [X] T051 [US4] quickstart.md 9번과 10번 확인

---

## Phase 7: 마무리

- [X] T052 쓰지 않는 `vite/src/data/dummyData.json`, `vite/public/coins/`, 디버깅용 `console.log`, 쓰지 않는 컴포넌트와 타입 정리
- [X] T053 `npm --prefix vite run lint`의 기존 오류 1개와 경고 12개를 포함해 모두 해결
- [X] T054 `vite/src/App.tsx`에 없는 주소 안내 추가, `vite/index.html`의 언어를 한국어로 수정
- [X] T055 [P] `vite/vercel.json`에 `/api` 전달과 새로고침 처리 추가. `/api` 규칙을 먼저 둠
- [X] T056 [P] `README.md`를 소개, 구조, ERD, API 문서 주소, 실행 방법, 개선 전후로 다시 작성
- [X] T057 quickstart.md의 자동 확인과 직접 확인 전체 실행. 빌드 결과에서 개인키와 외부 키 검색 0건 확인

**확인**: 로컬에서 할 일이 모두 끝난다.

---

## Phase 8: 배포

**시작하기 전에 따로 확인받는다.** Neon, Cloudflare, Vercel 계정과 비밀값 입력은 프로젝트 소유자가 직접 한다.

- [X] T058 Neon에 DB를 만들고 `api/drizzle/`과 `api/src/db/seed.ts` 적용. API용 계정에는 조회 권한만 부여
- [X] T059 `api/wrangler.jsonc`로 Workers 배포. DB 주소는 Workers Secret에 저장
- [X] T060 `vite/vercel.json`에 Workers 주소를 넣고 Vercel 배포, `mintyway.6luv.dev` 연결. 무료 요금제인지 확인
- [ ] T061 quickstart.md의 배포 후 확인 실행. 첫 응답 5초, 요청당 CPU 10ms, 조회 전용 계정 확인
  - 첫 응답은 2.49초로 통과. CPU는 일부 요청이 10ms를 넘었지만 모두 성공

---

## 순서와 의존 관계

```mermaid
flowchart LR
  P1[1 준비] --> P2[2 API 기반]
  P1 --> P3[3 안전한 데모]
  P2 --> P4[4 런치패드]
  P3 --> P4
  P4 --> P5[5 토큰]
  P5 --> P6[6 API 문서]
  P6 --> P7[7 마무리]
  P7 --> P8[8 배포]
```

- 이야기 2는 이야기 1에서 만든 API 호출 코드와 안내 화면을 함께 쓴다.
- 이야기 4는 다섯 가지 조회가 모두 있어야 끝난다.

## 같이 할 수 있는 작업

- **Phase 2**: T004~T007 테스트 네 개
- **Phase 3**: T016과 T017, 그다음 T020~T023 화면 네 묶음
- **Phase 4**: T031~T033
- **Phase 5**: T038과 T039, 그다음 T044와 T046

## 진행 방식

1. Phase 1~4를 먼저 끝내면 최소로 보여줄 수 있는 데모가 된다.
2. Phase가 끝날 때마다 테스트와 빌드를 확인하고 커밋 단위로 나눈다.
3. 구현하다 명세와 다른 점이 나오면 코드를 맞추기 전에 명세부터 고친다.
