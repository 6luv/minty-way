# Data Model: 공개 데모와 조회 서비스

## ERD

```mermaid
erDiagram
  tokens ||--o| launchpads : "판매한다"
  tokens ||--o{ token_holders : "보유자가 있다"
  tokens ||--o{ social_links : "링크가 있다"

  tokens {
    char(42) address PK "소문자 주소"
    varchar(100) name
    varchar(20) symbol
    text image_url "없으면 기본 이미지"
    smallint decimals "기본 18"
    numeric(78) total_supply "최소 단위"
    token_kind kind "meme, basic, pro"
    char(42) owner_address
    boolean is_mintable
    boolean is_burnable
    boolean is_freezable
    boolean is_blacklistable
    boolean is_recoverable
    boolean is_owner_changeable
    timestamptz created_at
  }

  launchpads {
    char(42) token_address PK, FK
    text description
    text image_url "없으면 기본 이미지"
    numeric(78) token_pool "판매 수량, 최소 단위"
    numeric(78) target_amount_wei "목표 금액"
    integer winning_tickets "당첨 티켓 수"
    integer subscriber_count
    timestamptz subscription_start_at
    timestamptz subscription_end_at
    timestamptz ticket_start_at
    timestamptz ticket_end_at
    timestamptz lottery_start_at
    timestamptz lottery_end_at
    timestamptz redemption_at
    demo_phase demo_phase "샘플이 유지할 단계"
    timestamptz created_at
  }

  token_holders {
    char(42) token_address PK, FK
    char(42) holder_address PK
    numeric(78) balance "최소 단위"
  }

  social_links {
    char(42) token_address PK, FK
    link_type type PK "website, whitepaper, github, x, telegram, discord"
    text url
  }
```

## 이렇게 나눈 이유

- **주소를 기본 키로 쓴다.** 토큰 주소는 바뀌지 않고 중복되지 않으며, URL에서도 그대로 쓴다.
- **권한은 토큰에 합쳤다.** 토큰마다 정확히 하나이고 항상 함께 읽으므로 테이블을 나누지 않는다.
- **런치패드의 기본 키는 토큰 주소다.** 한 토큰에 최대 하나라는 규칙을 DB가 직접 지킨다.
- **이름과 심볼은 토큰에만 저장한다.** 런치패드에 복사하면 서로 달라질 수 있다.
- **티켓 가격은 저장하지 않는다.** 목표 금액과 당첨 티켓 수로 계산할 수 있어, 값이 어긋나는 것을 막는다.

## 데이터 규칙

| 대상 | 규칙 |
|---|---|
| 모든 주소 | `^0x[0-9a-f]{40}$` |
| `tokens.decimals` | 0 이상 18 이하 |
| `tokens.total_supply` | 0보다 큼 |
| `launchpads` 수량과 금액 | 0보다 큼. `subscriber_count`는 0 이상 |
| `launchpads.target_amount_wei` | `winning_tickets`로 나누어떨어짐 |
| `launchpads` 일정 | 구독 시작 < 구독 종료 ≤ 티켓 시작 < 티켓 종료 ≤ 추첨 시작 < 추첨 종료 ≤ 분배 |
| `token_holders.balance` | 0보다 큼 |
| `social_links.url` | `https://`로 시작 |
| 자식 테이블 | 토큰을 삭제하면 함께 삭제 |

여러 테이블을 함께 봐야 하는 규칙은 샘플 데이터 테스트로 확인한다.

- 보유량의 합은 총 발행량과 같다.
- 판매 수량은 총 발행량을 넘지 않는다.

샘플 규모에서는 전체를 읽어도 충분하므로 검색용 인덱스는 만들지 않는다.

## 계산해서 응답하는 값

| 값 | 계산 |
|---|---|
| 티켓 가격(wei) | `target_amount_wei / winning_tickets` |
| 토큰 1개 가격(wei) | `target_amount_wei × 10^decimals / token_pool`, 소수점 아래 버림 |
| 보유 비율(%) | `balance / total_supply × 100`, 소수점 둘째 자리까지 버림 |

## 런치패드 단계

```mermaid
stateDiagram-v2
  direction LR
  [*] --> 구독전
  구독전 --> 구독중: 구독 시작
  구독중 --> 티켓구매전: 구독 종료
  티켓구매전 --> 티켓구매중: 티켓 시작
  티켓구매중 --> 추첨전: 티켓 종료
  추첨전 --> 추첨중: 추첨 시작
  추첨중 --> 분배전: 추첨 종료
  분배전 --> 종료: 분배 시각
```

단계는 저장하지 않고 일정과 현재 시각으로 계산한다. 앞뒤 시각이 같으면 사이 단계는 건너뛴다.

## 샘플 일정 계산

`demo_phase`는 `subscription`, `ticket`, `ended` 중 하나이거나 비어 있다. 비어 있으면 저장된 일정을 그대로 쓴다.

1. 단계의 기준 시각을 고른다. 구독은 구독 시작, 티켓 구매는 티켓 시작, 종료는 분배 시각이다.
2. 기준 시각의 날짜가 **어제(UTC)**가 되도록, 일정 7개를 모두 같은 일수만큼 옮긴다.

시각과 간격은 유지된다. 구독과 티켓 구매 샘플은 해당 단계가 **2일 이상** 이어져야 오늘 하루 종일 그 단계에 머문다. 이 규칙은 샘플 데이터 테스트로 확인한다.

## 샘플 데이터

실존하지 않는 이름을 쓰고, 주소는 샘플임을 알아보기 쉬운 `0xde30…0001` 형태로 둔다.

| 토큰 | 심볼 | 종류 | 런치패드 단계 |
|---|---|---|---|
| Mint Leaf | MLEAF | Pro | 구독 중 |
| Paper Boat | PBOAT | Basic | 티켓 구매 중 |
| Night Owl | NOWL | Pro | 종료 |
| Blue Marble | BMRB | Basic | 구독 중 |
| Tiny Fox | TFOX | Meme | 없음 |
| Wave Point | WAVEP | Meme | 없음 |

## 샘플 지갑

주소는 `0xde300000000000000000000000000000000000ff`로 고정한다. 별도 테이블은 만들지 않는다. 소유 토큰은 `tokens.owner_address`로, 보유량은 `token_holders`로 알 수 있다. 포인트는 화면에만 쓰는 고정값이라 저장하지 않는다.

| 토큰 | 샘플 지갑이 소유 | 샘플 지갑이 보유 | 보여주려는 것 |
|---|---|---|---|
| Mint Leaf | O | O | 내가 만든 구독 중인 런치패드 |
| Night Owl | O | O | 내가 만든 종료된 런치패드 |
| Tiny Fox | O | O | 런치패드 생성 버튼 |
| Paper Boat | X | O | 다른 사람의 토큰 보유 |
| Blue Marble, Wave Point | X | X | 관련 없는 토큰 |

화면에 적힌 샘플 지갑 주소가 샘플 데이터와 같은지는 테스트로 확인한다.

## 명세와의 연결

| 명세의 데이터 | 테이블 |
|---|---|
| 토큰, 토큰 권한 | `tokens` |
| 토큰 보유자, 지갑의 보유 토큰 | `token_holders` |
| 소셜 링크 | `social_links` |
| 런치패드 | `launchpads` |
