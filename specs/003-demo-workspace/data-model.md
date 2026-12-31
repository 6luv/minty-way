# Data Model: 샘플 지갑 체험 공간

기존 공용 테이블(`public`)은 바꾸지 않는다. 체험 데이터는 `demo` 스키마에 따로 둔다.

## ERD

```mermaid
erDiagram
  workspaces ||--o{ demo_tokens : "가진다"
  demo_tokens ||--o{ demo_token_holders : "보유자가 있다"
  demo_tokens ||--o{ demo_social_links : "링크가 있다"
  demo_tokens ||--o| demo_launchpads : "판매한다"
  demo_launchpads ||--o| demo_participations : "참여한다"

  workspaces {
    bigint id PK
    char(64) token_hash UK "쿠키 값의 SHA-256"
    integer points "0 이상, 시작 10000"
    integer action_count "0~200"
    integer token_count "만든 토큰, 0~5"
    integer recipient_count "보낸 주소 누적, 0~500"
    timestamptz created_at
    timestamptz expires_at "만든 시각 + 24시간"
  }

  demo_tokens {
    bigint workspace_id PK, FK
    char(42) address PK
    text etc "나머지 열은 public.tokens와 같음"
  }

  demo_token_holders {
    bigint workspace_id PK, FK
    char(42) token_address PK, FK
    char(42) holder_address PK
    numeric(78) balance "0 이상"
  }

  demo_social_links {
    bigint workspace_id PK, FK
    char(42) token_address PK, FK
    link_type type PK
    text url
  }

  demo_launchpads {
    bigint workspace_id PK, FK
    char(42) token_address PK, FK
    text etc "나머지 열은 public.launchpads와 같음"
  }

  demo_participations {
    bigint workspace_id PK, FK
    char(42) token_address PK, FK
    integer ticket_count "0~30"
    timestamptz subscribed_at
  }
```

ERD의 `demo_` 이름은 실제로 `demo.tokens`처럼 스키마로 구분한다.

## 규칙

| 규칙 | DB가 지키는 방법 |
|---|---|
| 데이터는 체험 공간 하나에 속한다 | 모든 기본 키와 외래 키가 `workspace_id`로 시작한다. 다른 공간의 토큰을 가리킬 수 없다 |
| 포인트와 잔액은 음수가 될 수 없다 | `CHECK (points >= 0)`, `CHECK (balance >= 0)` |
| 구독은 한 번 | `participations`의 기본 키가 `(workspace_id, token_address)` |
| 티켓은 30장까지 | `CHECK (ticket_count BETWEEN 0 AND 30)` |
| 토큰마다 런치패드 하나 | `launchpads`의 기본 키가 `(workspace_id, token_address)` |
| 사용량 한도 | `workspaces`의 횟수 열과 CHECK |
| 체험 공간을 지우면 모두 지워진다 | 외래 키 `ON DELETE CASCADE` |

- 잔액이 0인 행은 남겨두고, 조회에서 뺀다. 공용 테이블의 `balance > 0` 제약과 다른 점이다.
- 공용 테이블의 주소 형식, 일정 순서, 티켓 가격 제약은 그대로 옮긴다. 판매 수량이 당첨 티켓 수로 나누어떨어져야 한다는 컨트랙트 규칙은 새로 넣는다.
- 새 토큰의 주소는 서버가 무작위로 만든다.

## 시작 상태

`public`의 토큰 6개, 보유자, 링크, 런치패드 4개를 SQL로 복사한다. 티켓 구매 단계인 Paper Boat에는 구독 기록(티켓 0장)을 하나 넣는다. 이미 낸 것으로 보고 포인트는 10,000에서 시작한다.

## 한도

| 대상 | 한도 | 이유 |
|---|---|---|
| 유효한 체험 공간 | 500개 | 저장 공간과 DB 사용 시간 보호 |
| 공간마다 실행 | 200번 | 반복 요청 방지 |
| 공간마다 만드는 토큰 | 5개 | 체험에 충분한 수. 토큰마다 런치패드가 하나라 함께 제한된다 |
| 공간마다 보내는 주소 | 누적 500개, 한 번에 100개 | 보유자 행이 끝없이 늘어나는 것 방지 |

보유자 행을 500개 공간에 552개씩 넣어 재보니 83MB였다(PGlite). 가장 큰 테이블이 이 정도라 Neon 무료 한도 1GB 안에 들어온다.

## 권한

| DB 계정 | `public` | `demo` |
|---|---|---|
| 관리자(이 컴퓨터에서만) | 전부 | 전부 |
| 새 API 계정 `minty_api_app` | 조회만 | 조회, 추가, 수정, 삭제 |

API에 실수가 있어도 공용 샘플은 바꿀 수 없다(FR-004). 지금 쓰는 조회 전용 계정 `minty_api_reader`는 전환을 확인한 뒤 없앤다.
