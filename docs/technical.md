# Minty Way 기술 문서

## 구조

<p align="center">
  <img src="../assets/readme/architecture.svg" width="100%" alt="브라우저가 Vercel의 React 화면에 접속하고, /api 요청은 Cloudflare의 Hono API로 전달되며, Hono가 Neon PostgreSQL을 조회하는 구조" />
</p>

| 기술 | 고른 이유 |
| :--- | :--- |
| Hono, Cloudflare Workers | 관리할 서버가 없고 무료로 계속 운영할 수 있습니다. |
| Neon PostgreSQL | 한 번에 보내는 짧은 트랜잭션만 쓰므로 연결을 유지하지 않는 HTTP 방식으로 충분합니다. |
| Zod OpenAPI | 정의 하나로 입력 검사와 Swagger 문서를 함께 만듭니다. |
| Vercel | `/api` 요청을 Workers로 전달합니다. 화면과 API의 주소가 같아 CORS 설정이 필요 없습니다. |

화면은 React, TypeScript, Chakra UI로 만들고 테스트는 Vitest와 PGlite로 작성했습니다.

## 해결한 문제

### 다른 사람에게는 빈 화면만 보이던 문제

토큰과 런치패드 목록이 만든 사람의 `localStorage`에만 있었습니다. 목록을 DB로 옮기고, 상세 화면은 URL의 주소로 API를 조회하게 바꿨습니다. 이제 누구에게나 같은 목록이 보이고, 상세 주소도 바로 열립니다.

### 개인키가 브라우저에 노출될 수 있던 문제

운영 지갑의 개인키를 `VITE_` 환경 변수로 받아서, 빌드하면 누구나 볼 수 있는 JS 파일에 들어가는 구조였습니다. 환경 변수로 기능만 끄면 설정 실수로 다시 켜질 수 있어, 거래 코드를 화면에서 아예 지웠습니다.

### 0.009 ETH가 넘으면 금액이 틀어지는 문제

ETH는 소수점 18자리까지 써서 JavaScript `Number`로는 정확히 계산할 수 없습니다. DB는 `numeric(78)`, 계산은 `BigInt`, API 응답은 문자열로 통일했습니다.

### 시간이 지나면 런치패드가 모두 종료되는 문제

매일 날짜를 고치는 예약 작업은 멈추면 같은 문제가 다시 생깁니다. DB는 그대로 두고, 조회할 때 일정을 옮겨서 응답하게 했습니다.

### 동시에 요청하면 가진 것보다 많이 보내지던 문제

잔액을 확인한 뒤 따로 저장하면, 잔액 100에서 30씩 20번 동시에 보냈을 때 600이 나갔습니다. 방문자의 체험 공간을 먼저 잠그고, 조건을 포함한 SQL 한 문장으로 잔액 차감과 입금을 함께 처리했습니다. 같은 시험에서 3번만 성공하고 10이 남습니다. PostgreSQL에서 연결 20개로 전송, 구독, 티켓 구매, 생성을 세 번씩 확인했습니다.

### 로그인 없이 방문자의 데이터를 나누는 문제

샘플 지갑을 연결하면 샘플을 복사한 24시간짜리 체험 공간을 만듭니다. 공간은 화면 코드가 읽을 수 없는 쿠키로만 찾고, DB에는 쿠키의 해시만 저장합니다. 체험 데이터는 별도 스키마에 두어, API 계정으로는 원본 샘플을 바꿀 수 없습니다.

### 화면 용량이 크던 문제

사용하지 않는 코드와 라이브러리를 정리해서 JS 용량이 3,127kB에서 1,628kB로 줄었습니다.

## API 목록

| 요청 | 설명 |
| :--- | :--- |
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 샘플 토큰과 수량 |

금액과 수량은 최소 단위의 문자열입니다.

`/api/workspace` 아래에는 체험 공간의 조회와 실행 요청 15개가 있습니다. 토큰과 런치패드 만들기, 구독, 티켓 구매, 전송, 권한 없애기, 소셜 링크 수정을 할 수 있습니다. 요청과 오류는 [체험 공간 API 설계](../specs/003-demo-workspace/contracts/api.md)에 있습니다.

## ERD

```mermaid
erDiagram
  tokens ||--o| launchpads : "판매한다"
  tokens ||--o{ token_holders : "보유자가 있다"
  tokens ||--o{ social_links : "링크가 있다"

  tokens {
    char(42) address PK
    varchar(20) symbol
    numeric(78) total_supply "최소 단위"
    char(42) owner_address
  }
  launchpads {
    char(42) token_address PK, FK
    numeric(78) target_amount_wei
    integer winning_tickets
    timestamptz subscription_start_at
    demo_phase demo_phase "샘플이 유지할 단계"
  }
  token_holders {
    char(42) token_address PK, FK
    char(42) holder_address PK
    numeric(78) balance "최소 단위"
  }
  social_links {
    char(42) token_address PK, FK
    link_type type PK
    text url
  }
```

전체 열과 제약 조건은 [data-model.md](../specs/001-public-demo/data-model.md)에 있습니다. 체험 공간의 테이블 6개는 [체험 공간 ERD](../specs/003-demo-workspace/data-model.md)에 따로 있습니다.

## 설계 문서

API는 GitHub Spec Kit으로 명세를 먼저 쓰고 구현했습니다.

- [기능 명세](../specs/001-public-demo/spec.md)
- [설계](../specs/001-public-demo/plan.md)
- [기술을 고른 이유와 다른 선택지](../specs/001-public-demo/research.md)
- [작업 목록](../specs/001-public-demo/tasks.md)
- [체험 공간 명세](../specs/003-demo-workspace/spec.md)와 [설계](../specs/003-demo-workspace/plan.md)

## 스마트 컨트랙트

데모는 컨트랙트를 호출하지 않습니다. 컨트랙트에서 찾은 취약점 7개는 공격을 테스트로 재현한 뒤 고쳤습니다. 내용은 [컨트랙트 보안 명세](../specs/002-contract-security/spec.md)에 있습니다.

추첨 결과는 관리자가 입력하므로, 추첨이 공정했는지는 컨트랙트가 보장하지 않습니다. 외부 보안 감사는 받지 않았습니다.
