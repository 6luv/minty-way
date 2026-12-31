---
description: "샘플 지갑 체험 공간 작업 목록"
---

# Tasks: 샘플 지갑 체험 공간

**Input**: [spec.md](spec.md), [plan.md](plan.md), [data-model.md](data-model.md), [api.md](contracts/api.md), [research.md](research.md), [quickstart.md](quickstart.md)

**Tests**: 헌장 III에 따라 API는 테스트를 먼저 쓰고 실패를 확인한 뒤 구현한다. 화면은 단계마다 브라우저에서 확인한다.

**표기**: `[P]`는 다른 파일이라 같이 할 수 있는 작업, `[US1]`은 명세의 사용자 이야기 번호다. 경로는 저장소 루트 기준이다.

## Phase 1: 기반

- [X] T001 `api/src/db/schema.ts`의 열을 함께 쓰도록 묶고 `api/src/db/demo-schema.ts`와 마이그레이션 추가. 공용 테이블은 바뀌지 않아야 한다
- [X] T002 `api/tests/workspace.test.ts`에 만들기, 조회, 되돌리기, 만료, 방문자 분리, 캐시 금지 테스트 작성
- [X] T003 `api/src/db/workspace.ts`와 `api/src/routes/workspace.ts` 구현. 공용 조회와 같은 함수를 쓴다
- [X] T004 [P] `api/src/app.ts`에서 체험 공간만 쓰기를 받고 캐시하지 않게 수정
- [X] T005 [P] `api/src/worker.ts`와 `api/wrangler.jsonc`에 트랜잭션, 예약 삭제, 요청 제한 연결
- [X] T006 [P] `api/scripts/openapi.ts`로 API 문서를 미리 만들고, 코드와 다르면 실패하는 테스트 추가
- [X] T007 [P] `vite/src`에 체험 공간 Context와 쓰기 요청 함수 추가. 만드는 요청은 한 번만 보낸다

## Phase 2: 런치패드 참여 [US1]

- [X] T008 [US1] 구독과 티켓 구매 테스트를 `api/tests/workspace-launchpads.test.ts`에 작성
- [X] T009 [US1] `api/src/db/workspace-launchpads.ts`와 `api/src/routes/workspace-launchpads.ts` 구현
- [X] T010 [P] [US1] 상단 포인트, 되돌리기, 런치패드 상세의 구독과 티켓 구매 연결

## Phase 3: 토큰과 런치패드 만들기 [US2]

- [X] T011 [US2] 토큰 생성 테스트와 구현을 `workspace-tokens` 파일에 작성
- [X] T012 [P] [US2] 런치패드 생성 테스트와 구현을 `workspace-launchpads` 파일에 작성
- [X] T013 [P] [US2] 두 생성 창의 입력 검사, 일정 기본값, 이미지 안내

## Phase 4: 다중 전송 [US3]

- [X] T014 [US3] 전송 테스트와 구현을 `workspace-tokens` 파일에 작성
- [X] T015 [P] [US3] 다중 전송 화면의 토큰 고르기와 입력 검사

## Phase 5: 토큰 관리 [US4]

- [X] T016 [US4] 권한 없애기와 소셜 링크 테스트와 구현을 `workspace-tokens` 파일에 작성
- [X] T017 [P] [US4] 소셜 링크 창, 권한 없애기, 소유자가 아닐 때 버튼 막기

## Phase 6: 확인

- [X] T018 API 테스트 전체, 타입 검사, 화면 린트와 빌드, 기존 화면 테스트
- [X] T019 PostgreSQL에서 연결 20개로 전송, 구독, 티켓 구매를 세 번 실행
- [X] T020 두 방문자로 [quickstart.md](quickstart.md)의 순서를 PC와 휴대폰 폭에서 확인
- [X] T021 README와 `docs/technical.md`에 체험 공간 반영

## Phase 7: 배포 (허락을 받은 뒤)

- [X] T022 새 DB 계정 `minty_api_app`을 만들고 마이그레이션 적용. 공용 샘플을 수정할 수 없는지 확인
- [ ] T023 API와 화면을 배포하고 쿠키 전달, 캐시, 요청 제한, 예약 삭제 확인
  - 예약 삭제의 첫 실행(매일 04:00) 확인이 남음. 요청 제한은 대략적이라, 5번이 아니라 11번 만든 뒤 막혔음
- [X] T024 요청마다 CPU 측정
  - 99개 요청 모두 성공, 25개가 10ms를 넘음. 가장 큰 값은 43ms
- [ ] T025 이전 조회 전용 계정 삭제
