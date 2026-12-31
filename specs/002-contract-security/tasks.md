---
description: "스마트 컨트랙트 취약점 수정 작업 목록"
---

# Tasks: 스마트 컨트랙트 취약점 수정

**Input**: [spec.md](spec.md), [plan.md](plan.md)

**Tests**: 원래 코드(커밋 `36b3ab7`)에서 공격이 성공하는지 먼저 확인한 뒤 고친다. 저장소에는 공격이 거부되는 테스트만 남긴다.

---

## Phase 1: 재현

- [X] T001 원래 컨트랙트를 저장소 밖에 복사하고 취약점 7개의 공격이 성공하는지 확인. 결과는 아래 표

| 문제 | 원래 코드에서 확인한 결과 |
|---|---|
| 2-1 | 외부인이 모금액 10 ETH 중 9.999901 ETH를 분배 함수로 가져감. 0원에 산 티켓으로 토큰 전부와 10 ETH 환불도 가능 |
| 2-2 | 기다리지 않고 구독, 구매, 추첨, 분배를 연속으로 실행 |
| 2-3 | 외부인이 런치패드를 등록하고 전체 목록을 삭제 |
| 2-4 | 외부인이 자기 포인트를 9,999점 추가하고 남의 포인트를 차감 |
| 2-5 | 동결되거나 블랙리스트에 오른 계정의 토큰을 `transferFrom`으로 이동 |
| 2-6 | 발행 기능을 없앤 뒤에도 `isMintable`이 `true`이고, 권한을 다시 받아 발행 |
| 2-7 | 소유권을 넘기거나 포기한 이전 소유자가 권한을 주고 발행 |

## Phase 2: 이야기 1 - 런치패드 참여자의 돈을 지키기 (P1)

- [X] T002 [US1] `vite/test/launchpad.test.cjs`에 권한, 금액, 기간, 판매 취소, 재진입 테스트 작성
- [X] T003 [US1] `vite/contracts/launchpad/Launchpad.sol` 수정

## Phase 3: 이야기 2 - 토큰 제한이 우회되지 않게 하기 (P1)

- [X] T004 [US2] `vite/test/tokens.test.cjs`에 동결, 기능 없애기, 소유권 테스트 작성
- [X] T005 [US2] `vite/contracts/permissions/proPlan.sol`, `basicPlan.sol`, `memePlan.sol` 수정

## Phase 4: 이야기 3 - 목록과 포인트 보호 (P2)

- [X] T006 [US3] `vite/test/managers.test.cjs`에 등록, 삭제, 포인트 테스트 작성
- [X] T007 [US3] `vite/contracts/launchpad/LaunchpadManager.sol`, `vite/contracts/points/pointsManager.sol` 수정

## Phase 5: 마무리

- [X] T008 `vite/hardhat.config.cjs`의 결과 위치를 바꾸고 `vite/package.json`에 `test:contracts` 추가
- [X] T009 전체 컨트랙트 테스트, 타입 검사, 린트 통과 확인. 컨트랙트 테스트는 설치되어 있던 컴파일러 0.8.26으로 실행
- [ ] T010 설정된 컴파일러 0.8.24로 `npm run test:contracts` 실행. 처음 실행할 때 Hardhat이 컴파일러를 내려받음
