# API 설계: 샘플 지갑 체험 공간

[spec.md](../spec.md)의 요구사항을 15개 요청으로 나눈 설계다. 이 문서는 구현 전에 확인하기 위한 것이다. 최종 OpenAPI 문서는 코드에서 만든다(FR-018).

## 공통 규칙

- 모든 주소는 `/api/workspace`로 시작한다. 기존 공용 조회 5개는 바꾸지 않는다.
- 성공과 오류를 포함한 모든 응답에 `Cache-Control: private, no-store`를 넣는다.
- 주소는 대소문자를 가리지 않고 받으며, 소문자로 저장하고 응답한다.
- 금액과 수량은 최소 단위의 정수 문자열이다. 토큰 1개와 1 ETH는 모두 `"1000000000000000000"`(10^18)이다.
- 시각은 UTC 기준 ISO 8601 문자열이다. 단계는 서버 시각으로 판단하고, 시작 시각은 포함하고 종료 시각은 포함하지 않는다.
- 본문이 있는 요청은 `Content-Type: application/json`이어야 한다. 본문이 없거나, 형식이 다르거나, 정하지 않은 필드가 있으면 `INVALID_BODY`다.
- 체험 공간 만들기, 되돌리기, 구독, 권한 없애기에는 본문이 없다.
- 글자는 앞뒤 공백을 지운 뒤 길이를 센다. HTML 태그도 일반 글자로 저장한다. DB에 넣을 수 없는 널 문자(U+0000)는 거절한다.

### 방문자 구분

```http
Set-Cookie: __Host-workspace=<무작위 값>; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Strict
```

체험 공간은 이 쿠키로만 찾는다. 요청의 다른 곳에서 공간 번호를 받지 않는다. 쿠키가 없거나, 끝났거나, 모르는 값이면 모두 같은 `WORKSPACE_REQUIRED`로 응답한다(FR-003, FR-005).

### 실행 횟수와 한도

- 아래 표의 3번과 9번부터 15번까지의 요청이 성공하면 실행 횟수가 1 늘어난다. 만들기와 조회는 세지 않는다.
- 실패한 요청은 아무것도 바꾸지 않고, 실행 횟수에도 넣지 않는다.
- 체험 공간마다 실행 200번, 만든 토큰 5개, 보낸 주소 누적 500개까지다(FR-017).

### 다시 보내기

중복 실행을 막는 `Idempotency-Key`는 쓰지 않는다. 처리는 끝났지만 응답을 받지 못한 경우, 같은 요청을 다시 보내면 결과가 다르다.

| 요청 | 다시 보냈을 때 |
|---|---|
| 티켓 구매, 토큰 전송, 토큰 만들기 | **두 번 적용될 수 있다.** 다시 보내기 전에 상태를 조회해야 한다 |
| 런치패드 만들기 | 토큰마다 하나라서 `LAUNCHPAD_EXISTS`가 된다 |
| 되돌리기 | 안전하다. 다시 시작 상태가 되며 실행 횟수만 1 늘어난다 |
| 구독, 권한 없애기 | 안전하다. 409가 오고 상태는 그대로다 |
| 소셜 링크 바꾸기 | 안전하다. 같은 내용으로 다시 저장하며 실행 횟수만 1 늘어난다 |

## 요청 목록

| 번호 | 메서드 | 경로 (`/api/workspace` 뒤) | 하는 일 | 요구사항 |
|---|---|---|---|---|
| 1 | POST | (없음) | 체험 공간 만들기 | FR-001, 002, 017 |
| 2 | GET | (없음) | 포인트, 끝나는 시각, 사용량 조회 | FR-003, 005 |
| 3 | POST | `/reset` | 처음 상태로 되돌리기 | FR-006 |
| 4 | GET | `/tokens?q` | 토큰 목록과 검색 | FR-003 |
| 5 | GET | `/tokens/{address}` | 토큰 상세 | FR-003 |
| 6 | GET | `/launchpads?q` | 런치패드 목록과 검색 | FR-003 |
| 7 | GET | `/launchpads/{address}` | 런치패드 상세와 참여 상태 | FR-003, 007, 008 |
| 8 | GET | `/wallet-tokens` | 샘플 지갑의 보유 토큰 | FR-003 |
| 9 | POST | `/tokens` | 토큰 만들기 | FR-009 |
| 10 | POST | `/launchpads` | 런치패드 만들기 | FR-010 |
| 11 | POST | `/launchpads/{address}/subscription` | 구독 | FR-007 |
| 12 | POST | `/launchpads/{address}/tickets` | 티켓 구매 | FR-008 |
| 13 | POST | `/tokens/{address}/transfers` | 여러 주소로 전송 | FR-011 |
| 14 | DELETE | `/tokens/{address}/permissions/{permission}` | 권한 없애기 | FR-012 |
| 15 | PUT | `/tokens/{address}/social-links` | 소셜 링크 전체 바꾸기 | FR-012 |

FR-013(동시 요청)과 FR-016(이유 구분)은 모든 쓰기 요청에 적용한다. 런치패드의 `{address}`는 토큰 주소다.

## 조회 요청

4번부터 8번까지의 응답은 공용 조회와 같은 모양이고, 내 체험 공간의 데이터만 담는다.

- 차례대로 `TokenList`, `TokenDetail`, `LaunchpadList`, `LaunchpadDetail`, `WalletTokenList`다.
- `/wallet-tokens`는 주소를 받지 않고 항상 샘플 지갑을 조회한다.
- 런치패드 상세에만 `participation`을 더한다. `{ "subscribed": true, "ticketCount": 3, "ticketLimit": 30 }` 모양이다.
- 잔액이 0인 보유자와 보유 토큰은 응답에서 뺀다.
- 런치패드를 만들면 판매 수량은 어떤 보유자에게도 속하지 않는다. 그래서 `holders` 비율의 합이 100보다 작을 수 있다.
- 오류 순서: `INVALID_ADDRESS` 또는 `INVALID_QUERY`, `WORKSPACE_REQUIRED`, `TOKEN_NOT_FOUND` 또는 `LAUNCHPAD_NOT_FOUND`.

## 체험 공간

### 1. 만들기: `POST /api/workspace`

새로 만들면 201과 쿠키를 보낸다. 유효한 쿠키가 이미 있으면 200으로 지금 상태를 보내고 쿠키는 새로 주지 않는다. 두 응답의 모양은 같다.

```json
{
  "points": 10000, "expiresAt": "2027-01-01T05:00:00.000Z",
  "usage": {
    "actions": { "used": 0, "limit": 200 },
    "createdTokens": { "used": 0, "limit": 5 },
    "recipients": { "used": 0, "limit": 500 }
  }
}
```

오류 순서: `RATE_LIMITED`, `WORKSPACE_FULL`. 요청 제한은 DB에 가기 전에 확인하므로 200으로 끝나는 요청도 센다. 화면은 먼저 2번으로 조회하고, 401일 때만 1번을 보낸다.

### 2. 조회: `GET /api/workspace`

200과 위와 같은 모양으로 응답한다. 오류: `WORKSPACE_REQUIRED`

### 3. 되돌리기: `POST /api/workspace/reset`

토큰, 보유자, 링크, 런치패드, 참여 기록, 포인트를 시작 상태로 되돌린다. 200과 위와 같은 모양으로 응답한다.

- 쿠키와 `expiresAt`은 그대로다. 되돌려도 24시간이 늘어나지 않는다.
- 만든 토큰 수는 0이 된다. 실행 횟수는 1 늘고 보낸 주소 수는 그대로다. 되돌리기로 한도를 피할 수 없게 하기 위해서다.
- 되돌릴 때마다 샘플을 다시 복사하므로, 반복해서 DB에 부담을 주지 못하게 실행 횟수에 넣는다.

오류 순서: `WORKSPACE_REQUIRED`, `ACTION_LIMIT`

## 쓰기 요청

아래 오류 순서는 먼저 확인하는 것부터 적었다. 여러 조건이 틀리면 앞의 오류 하나만 보낸다.

### 9. 토큰 만들기: `POST /api/workspace/tokens`

```json
{
  "kind": "pro", "name": "Lemon Tea", "symbol": "LTEA",
  "totalSupply": "1000000000000000000000000",
  "ownerAddress": "0xde300000000000000000000000000000000000ff"
}
```

| 필드 | 규칙 |
|---|---|
| `kind` | `meme`, `basic`, `pro` 중 하나 |
| `name` | 1~100자 |
| `symbol` | 1~20자 |
| `totalSupply` | 0보다 큰 정수 문자열, 최대 78자리 |
| `ownerAddress` | 선택. 없으면 샘플 지갑. `meme`은 샘플 지갑만 가능 |

- `decimals`는 항상 18이다. 주소는 서버가 무작위로 만든다.
- 소유자가 누구든 발행량 전부를 샘플 지갑에 넣는다. 다른 주소를 소유자로 정하면 방문자는 이 토큰의 링크와 권한을 바꾸거나 런치패드를 만들 수 없다.
- 이미지는 받지 않는다. 응답의 `imageUrl`은 `null`이고 화면이 기본 이미지를 보여준다.
- 권한은 종류로 정한다. `meme`은 없고, `basic`은 `mintable`, `burnable`, `ownerChangeable`, `pro`는 6개 모두다.

201과 `TokenDetail`로 응답한다. 요청에서 온 값과 `permissions`를 빼면 다음과 같다.

```json
{
  "address": "0x7a1c5e0b9d4f4c2e8a6b3d1f0e9c7b5a4d3f2e1c", "imageUrl": null, "decimals": 18,
  "holders": [{ "address": "0xde300000000000000000000000000000000000ff", "balance": "1000000000000000000000000", "percentage": 100 }],
  "socialLinks": [], "hasLaunchpad": false
}
```

오류 순서: `INVALID_BODY`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`(실행 횟수, 만든 토큰 수)

### 10. 런치패드 만들기: `POST /api/workspace/launchpads`

```json
{
  "tokenAddress": "0x7a1c5e0b9d4f4c2e8a6b3d1f0e9c7b5a4d3f2e1c",
  "description": "레몬차를 나누는 가상의 프로젝트입니다.",
  "tokenPool": "100000000000000000000000", "targetAmountWei": "10000000000000000000", "winningTickets": 100,
  "schedule": {
    "subscriptionStartAt": "2026-12-31T05:00:00.000Z", "subscriptionEndAt": "2026-12-31T07:00:00.000Z",
    "ticketStartAt": "2026-12-31T07:00:00.000Z", "ticketEndAt": "2026-12-31T09:00:00.000Z",
    "lotteryStartAt": "2026-12-31T09:00:00.000Z", "lotteryEndAt": "2026-12-31T10:00:00.000Z",
    "redemptionAt": "2026-12-31T10:00:00.000Z"
  }
}
```

| 필드 | 규칙 |
|---|---|
| `tokenAddress` | 내가 소유하고 런치패드가 없는 토큰 |
| `description` | 1~1000자 |
| `tokenPool` | 0보다 큰 정수 문자열, 최대 78자리. `winningTickets`로 나누어떨어지고 샘플 지갑 잔액 이하 |
| `targetAmountWei` | 0보다 큰 정수 문자열, 최대 78자리. `winningTickets`로 나누어떨어짐 |
| `winningTickets` | 1~2147483647의 정수 |
| `schedule` | 구독 시작 < 구독 종료 ≤ 티켓 시작 < 티켓 종료 ≤ 추첨 시작 < 추첨 종료 ≤ 분배. 구독 시작은 지금보다 1시간 넘게 이르면 안 됨 |

성공하면 판매 수량을 샘플 지갑 잔액에서 뺀다. 이미지는 받지 않고 `imageUrl`은 `null`이다. 티켓 가격과 토큰 가격은 서버가 계산한다.

201과 `LaunchpadDetail`로 응답한다. 요청에서 온 값을 빼면 다음과 같다.

```json
{
  "ticketPriceWei": "100000000000000000", "tokenPriceWei": "100000000000000",
  "subscriberCount": 0, "socialLinks": [],
  "participation": { "subscribed": false, "ticketCount": 0, "ticketLimit": 30 }
}
```

오류 순서: `INVALID_BODY`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`, `TOKEN_NOT_FOUND`, `NOT_TOKEN_OWNER`, `LAUNCHPAD_EXISTS`, `INSUFFICIENT_BALANCE`

### 11. 구독: `POST /api/workspace/launchpads/{address}/subscription`

본문은 없다. 1,000포인트를 쓰고 구독자 수를 1 늘린다. 200으로 응답한다.

```json
{
  "points": 9000, "subscriberCount": 129,
  "participation": { "subscribed": true, "ticketCount": 0, "ticketLimit": 30 }
}
```

오류 순서: `INVALID_ADDRESS`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`, `LAUNCHPAD_NOT_FOUND`, `ALREADY_SUBSCRIBED`, `PHASE_CLOSED`, `INSUFFICIENT_POINTS`

`PHASE_CLOSED`를 받은 화면은 런치패드 상세를 다시 조회해 현재 단계를 보여준다.

### 12. 티켓 구매: `POST /api/workspace/launchpads/{address}/tickets`

```json
{ "quantity": 3 }
```

`quantity`는 이번에 살 장수이며 1~30의 정수다. 런치패드마다 모두 30장까지 살 수 있다. ETH 잔액은 없으므로 금액은 확인하지 않는다. 200으로 응답한다.

```json
{ "participation": { "subscribed": true, "ticketCount": 3, "ticketLimit": 30 } }
```

오류 순서: `INVALID_ADDRESS`, `INVALID_BODY`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`, `LAUNCHPAD_NOT_FOUND`, `PHASE_CLOSED`, `NOT_SUBSCRIBED`, `TICKET_LIMIT`

### 13. 전송: `POST /api/workspace/tokens/{address}/transfers`

```json
{
  "recipients": [
    { "address": "0xde300000000000000000000000000000000000a1", "amount": "30000000000000000000" },
    { "address": "0xde300000000000000000000000000000000000a2", "amount": "30000000000000000000" }
  ]
}
```

- `recipients`는 1~100줄이다. `amount`는 0보다 큰 정수 문자열이고 최대 78자리다.
- 샘플 지갑 주소가 있으면 `INVALID_BODY`다.
- 같은 주소는 수량을 합쳐 한 번 보낸다. 누적 500개도 합친 뒤의 주소 수로 센다.
- 토큰 소유자가 아니어도 잔액이 있으면 보낼 수 있다.
- 모두 성공하거나 모두 실패한다.

토큰 100개를 가지고 있었다면 200과 남은 잔액 40개로 응답한다.

```json
{ "balance": "40000000000000000000", "recipientCount": 2 }
```

오류 순서: `INVALID_ADDRESS`, `INVALID_BODY`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`(실행 횟수, 보낸 주소 수), `TOKEN_NOT_FOUND`, `INSUFFICIENT_BALANCE`

### 14. 권한 없애기: `DELETE /api/workspace/tokens/{address}/permissions/{permission}`

`permission`은 `mintable`, `burnable`, `freezable`, `blacklistable`, `recoverable`, `ownerChangeable` 중 하나다. 다른 값은 없는 경로로 보고 `NOT_FOUND`로 응답한다. 없앤 권한은 되돌리기 전에는 다시 켤 수 없다. 200으로 응답한다.

```json
{
  "permissions": {
    "mintable": false, "burnable": true, "freezable": true,
    "blacklistable": true, "recoverable": true, "ownerChangeable": true
  }
}
```

오류 순서: `INVALID_ADDRESS`, `NOT_FOUND`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`, `TOKEN_NOT_FOUND`, `NOT_TOKEN_OWNER`, `PERMISSION_ALREADY_REMOVED`

### 15. 소셜 링크 바꾸기: `PUT /api/workspace/tokens/{address}/social-links`

```json
{
  "socialLinks": [
    { "type": "website", "url": "https://example.com/lemon-tea" },
    { "type": "github", "url": "https://example.com/lemon-tea/github" }
  ]
}
```

- 보낸 목록으로 전부 바꾼다. 빠진 종류는 지워지고, 빈 배열이면 모두 지워진다.
- `type`은 `website`, `whitepaper`, `github`, `x`, `telegram`, `discord` 중 하나이며 한 번씩만 쓴다.
- `url`은 `https://`로 시작하는 올바른 주소이고 300자 이하다. 빈칸은 보내지 않는다.

200과 저장된 `socialLinks`를 요청과 같은 모양으로 응답한다.

오류 순서: `INVALID_ADDRESS`, `INVALID_BODY`, `WORKSPACE_REQUIRED`, `ACTION_LIMIT`, `TOKEN_NOT_FOUND`, `NOT_TOKEN_OWNER`

## 오류

형식은 기존 API와 같다. `/api/workspace` 아래의 없는 경로나 정하지 않은 메서드는 `NOT_FOUND`로 응답한다.

```json
{ "error": { "code": "ALREADY_SUBSCRIBED", "message": "이미 구독한 런치패드입니다." } }
```

| 상태 | 코드 | 메시지 |
|---|---|---|
| 400 | `INVALID_ADDRESS` | 주소 형식이 올바르지 않습니다. |
| 400 | `INVALID_QUERY` | 검색어는 100자 이하로 입력해 주세요. |
| 400 | `INVALID_BODY` | 입력한 내용을 확인해 주세요. |
| 401 | `WORKSPACE_REQUIRED` | 체험 공간이 없거나 끝났습니다. 샘플 지갑을 다시 연결해 주세요. |
| 403 | `NOT_TOKEN_OWNER` | 토큰 소유자만 할 수 있습니다. |
| 404 | `TOKEN_NOT_FOUND` | 토큰을 찾을 수 없습니다. |
| 404 | `LAUNCHPAD_NOT_FOUND` | 런치패드를 찾을 수 없습니다. |
| 404 | `NOT_FOUND` | 요청한 경로를 찾을 수 없습니다. |
| 409 | `ALREADY_SUBSCRIBED` | 이미 구독한 런치패드입니다. |
| 409 | `NOT_SUBSCRIBED` | 구독한 런치패드의 티켓만 살 수 있습니다. |
| 409 | `PHASE_CLOSED` | 지금은 진행 기간이 아닙니다. |
| 409 | `INSUFFICIENT_POINTS` | 포인트가 부족합니다. |
| 409 | `INSUFFICIENT_BALANCE` | 토큰 잔액이 부족합니다. |
| 409 | `TICKET_LIMIT` | 티켓은 런치패드마다 30장까지 살 수 있습니다. |
| 409 | `LAUNCHPAD_EXISTS` | 이미 런치패드가 있는 토큰입니다. |
| 409 | `PERMISSION_ALREADY_REMOVED` | 이미 없는 권한입니다. |
| 429 | `ACTION_LIMIT` | 체험 공간의 실행 한도를 모두 사용했습니다. |
| 429 | `RATE_LIMITED` | 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요. |
| 500 | `INTERNAL_ERROR` | 잠시 후 다시 시도해 주세요. |
| 503 | `WORKSPACE_FULL` | 지금은 체험 공간을 더 만들 수 없습니다. 나중에 다시 시도해 주세요. |

두 코드는 이유가 여러 가지라서, 알 수 있으면 아래 메시지로 바꿔 보낸다(FR-016).

| 코드 | 이유 | 메시지 |
|---|---|---|
| `INVALID_BODY` | 일정 순서 | 일정의 순서를 확인해 주세요. |
| `INVALID_BODY` | 이른 구독 시작 | 구독 시작 시간이 너무 이릅니다. |
| `INVALID_BODY` | 판매 수량 나누기 | 판매 수량은 당첨 티켓 수로 나누어떨어져야 합니다. |
| `INVALID_BODY` | 목표 금액 나누기 | 목표 금액은 당첨 티켓 수로 나누어떨어져야 합니다. |
| `INVALID_BODY` | 자기 주소로 전송 | 자기 주소로는 보낼 수 없습니다. |
| `INVALID_BODY` | 링크 형식 | 링크는 https://로 시작하는 300자 이하의 주소여야 합니다. |
| `ACTION_LIMIT` | 토큰 5개 | 토큰은 5개까지 만들 수 있습니다. |
| `ACTION_LIMIT` | 주소 누적 500개 | 보낼 수 있는 주소 500개를 넘었습니다. |

## 사용 흐름

1. `GET /api/workspace`가 401이면 `POST /api/workspace`를 보낸다. 201과 쿠키, 10,000포인트를 받는다.
2. Mint Leaf(`0xde30000000000000000000000000000000000001`)를 구독한다. 9,000포인트가 남고 구독자는 129명이 된다.
3. 다시 구독하면 409 `ALREADY_SUBSCRIBED`가 온다. 9,000포인트 그대로다.
4. 이미 구독된 Paper Boat(`0xde30000000000000000000000000000000000002`)의 티켓을 3장 산다. `ticketCount`는 3이다.
5. 28장을 더 사면 409 `TICKET_LIMIT`가 온다. 여전히 3장이다.
6. `GET /api/workspace`의 실행 횟수는 성공한 두 번만 세어 2다.
