# Implementation Plan: 스마트 컨트랙트 취약점 수정

**Branch**: 새로 만들지 않음 | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-contract-security/spec.md`

## Summary

취약점마다 원래 코드에서 공격이 성공하는지 먼저 확인하고, 고친 뒤 같은 공격이 거부되는 테스트로 바꾼다. 금액과 일정은 배포할 때 저장하고, 권한 검사는 OpenZeppelin 5의 기능을 쓴다.

## Technical Context

**Language/Version**: Solidity 0.8.24, Node.js 24

**Primary Dependencies**: Hardhat 2, hardhat-toolbox 5, OpenZeppelin Contracts 5. 모두 이미 설치되어 있으며 새로 추가하지 않는다

**Testing**: Hardhat 로컬 네트워크. `vite`에서 `npm run test:contracts`

**Constraints**: 실제 네트워크 연결 없음, 개인키 사용 없음

**Scale/Scope**: 컨트랙트 6개, 취약점 7개

## Constitution Check

| 원칙 | 설계에서 지키는 방법 | 결과 |
|---|---|---|
| I. 실제 자산을 움직이지 않는다 | 로컬 Hardhat 네트워크만 사용하고 배포하지 않는다 | 통과 |
| II. 비밀값은 서버에만 둔다 | 개인키와 환경 변수를 쓰지 않는다 | 통과 |
| III. 명세와 테스트를 먼저 쓴다 | 원래 코드에서 공격 성공을 확인한 뒤 고친다 | 통과 |
| IV. 동작하지 않는 것을 숨기지 않는다 | 남은 한계를 명세에 적고, 쌓지 못한 포인트는 이벤트로 남긴다 | 통과 |
| V. 작게 완성한다 | 무작위 추첨, 자동 실행, Factory를 넣지 않는다 | 통과 |

## 변경 설계

| 문제 | 변경 | 요구사항 |
|---|---|---|
| 2-1 금액을 호출자가 정함 | 배포할 때 저장하고 컨트랙트가 계산. 사용자 주소 대신 `msg.sender` 사용 | FR-001, 002, 003, 005 |
| 2-2 기간 검사 없음 | 일정 7개를 저장하고 함수마다 `block.timestamp` 검사 | FR-004 |
| 2-3 목록 삭제가 열림 | `Ownable`을 쓰고 등록과 삭제를 관리자로 제한 | FR-008 |
| 2-4 포인트가 열림 | 관리자가 허가한 주소 목록으로 제한 | FR-009 |
| 2-5 동결 우회 | 검사를 `_update()`로 옮기고 `recover()`만 예외 | FR-010 |
| 2-6 권한 재부여 | 상태값을 직접 바꾸고 `_grantRole()`에서 없앤 권한을 거부 | FR-011 |
| 2-7 이전 소유자 권한 | `_transferOwnership()`에서 권한을 함께 옮김 | FR-012 |

### 런치패드

- 기간은 시작 시각을 포함하고 종료 시각은 포함하지 않는다.
- 목표 금액은 `티켓 가격 × 당첨 티켓 수`다. 판매 수량이 당첨 티켓 수로 나누어떨어지지 않으면 배포를 거부해 남는 토큰이 없게 한다.
- 관리자는 당첨 수만 입력한다. 미당첨 수는 `산 티켓 - 당첨 티켓`으로 계산하므로 환불 대상이 빠지지 않는다.
- 티켓이 당첨 수보다 적게 팔렸거나 추첨 기간이 지나도록 결과가 없으면 **판매 취소**다. 구매자는 전액을 환불받고 판매자는 토큰을 되찾는다.
- 돈을 보내기 전에 상태를 먼저 바꾸고, 전송에 실패하면 전체를 되돌린다.
- `withdraw()`와 `receive()`는 없앤다. 분배 뒤 남은 돈은 모두 환불금이라 관리자가 꺼낼 이유가 없다.
- 플랫폼 몫에 더하던 `0.000001 ether`는 없앤다. 환불금에서 빠져나가 마지막 사람이 환불받지 못한다.

### 포인트: Factory 대신 허가 목록

Factory는 토큰 배포 코드를 모두 담아야 해서 크고 복잡하다. 관리자가 토큰 코드를 확인하고 주소를 등록하는 방식으로 충분하다.

토큰은 배포가 끝나야 등록할 수 있으므로, 생성자에서 주던 포인트는 쌓이지 않는다. 이때 토큰은 멈추지 않고 `PointsNotAdded` 이벤트를 남기며, 관리자가 등록할 때 `addPoints()`로 직접 넣는다. 배포 전에 예상 주소를 등록하는 방식은, 그 주소에 다른 코드를 배포해 포인트를 만들 수 있어 쓰지 않는다.

## Project Structure

```text
specs/002-contract-security/
├── spec.md
├── plan.md
└── tasks.md

vite/
├── contracts/launchpad/       # Launchpad, LaunchpadManager
├── contracts/permissions/     # proPlan, basicPlan, memePlan
├── contracts/points/          # pointsManager
├── contracts/test/            # 테스트에서만 쓰는 재진입 공격 컨트랙트
└── test/                      # Hardhat 테스트(.cjs)
```

`vite/artifacts`에는 예전 컴파일 결과가 커밋되어 있다. 테스트가 이 파일을 바꾸지 않도록 결과 위치를 이미 무시되는 `vite/cache/artifacts`로 옮긴다.
