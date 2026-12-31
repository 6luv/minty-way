# Minty Way

ERC-20 토큰 생성과 런치패드(토큰 판매) 서비스를 둘러보는 데모입니다. 2024년에 만든 dApp에 조회 API와 DB를 새로 붙여 다시 공개하는 프로젝트입니다.

> **데모입니다.** 토큰과 런치패드는 모두 가상의 샘플이며, 실제 거래는 일어나지 않습니다.

| | 주소 | 상태 |
|---|---|---|
| 화면 | `https://mintyway.6luv.dev` | 배포 예정 |
| API 문서 | `https://mintyway.6luv.dev/api/docs` | 배포 예정 |

지갑 없이 둘러볼 수 있습니다. 마이페이지만 지갑 연결이 필요하고, 지갑 프로그램 없이도 샘플 지갑을 쓸 수 있습니다. 샘플 지갑을 연결하면 토큰을 가진 사용자의 화면을, 본인 지갑을 연결하면 주소 표시를 확인할 수 있습니다. 본인 지갑에서는 주소만 읽고 서버로 보내지 않습니다.

## 구조

```mermaid
flowchart LR
  B[브라우저] -->|화면, /api 요청| V[Vercel<br/>React]
  V -->|/api 전달| W[Cloudflare Workers<br/>Hono]
  W -->|읽기 전용 계정| N[(Neon PostgreSQL)]
  M[로컬 명령] -->|테이블 생성, 샘플 입력| N
```

배포 후의 구조입니다. 브라우저는 주소 하나만 쓰고 Vercel이 `/api` 요청을 Workers로 전달하므로 CORS 설정이 필요 없습니다.

| 구분 | 기술 |
|---|---|
| API | TypeScript, Hono, Zod, Drizzle ORM, Cloudflare Workers |
| DB | PostgreSQL (운영 Neon, 로컬과 테스트 PGlite) |
| 화면 | React, Vite, Chakra UI |
| 테스트 | Vitest |

```text
api/               조회 API
├── src/           라우트, 응답 정의, DB 조회, 샘플 일정 계산
├── drizzle/       테이블 생성 SQL
└── tests/
vite/              화면
├── src/
└── contracts/     2024년 스마트 컨트랙트 (데모에서 사용하지 않음)
specs/             명세, 설계, 작업 목록
```

## ERD

핵심 열만 적었습니다. 전체 열과 제약은 [data-model.md](specs/001-public-demo/data-model.md)에 있습니다.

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

런치패드의 기본 키가 토큰 주소라서, 토큰 하나에 런치패드가 최대 하나라는 규칙을 DB가 지킵니다. 일정 순서와 금액 범위도 DB 제약으로 검사합니다.

## API

모두 로그인 없이 쓰는 조회 요청입니다.

| 요청 | 설명 |
|---|---|
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 샘플 토큰과 수량 |

오류는 모두 같은 형식입니다. 잘못된 주소(400)와 없는 데이터(404)를 구분하고, 서버 오류(500)의 원인은 로그에만 남깁니다.

```json
{ "error": { "code": "TOKEN_NOT_FOUND", "message": "토큰을 찾을 수 없습니다." } }
```

**금액과 수량은 문자열로 줍니다.** 1 ETH는 최소 단위로 `1000000000000000000`인데, JavaScript의 `Number`가 정확히 다룰 수 있는 정수(약 9,007조)를 넘습니다. 숫자로 주면 값이 달라질 수 있어 문자열로 주고, 계산은 `BigInt`로 합니다.

## 개선 전후

| 문제 | 해결 |
|---|---|
| 토큰과 런치패드 목록이 만든 사람의 브라우저(`localStorage`)에만 있어 다른 사람은 볼 수 없었음 | DB와 조회 API를 만들어 모두 같은 데이터를 봄 |
| 토큰 상세 주소를 바로 열면 흰 화면이 나옴 | 이전 화면이 넘긴 값 대신 URL의 주소로 조회 |
| 운영 지갑 개인키를 화면의 환경 변수(`VITE_`)로 받아, 빌드하면 브라우저 파일에 들어가는 구조 | 개인키를 쓰는 코드를 화면에서 삭제 |
| 다중 전송이 방문자의 메인넷(Arbitrum One) 자산을 실제로 보낼 수 있었음 | 거래 코드를 삭제하고 데모 안내로 변경 |
| 금액을 `Number`로 계산해 약 0.009 ETH를 넘으면 실패 | DB는 `numeric(78)`, 계산은 `BigInt`, 응답은 문자열 |
| 화면 JS 번들 3,127kB | 1,628kB |

## 기술 결정

- **샘플 일정은 조회할 때 옮깁니다.** 날짜가 고정되면 언젠가 모든 런치패드가 종료됩니다. 저장된 일정을 하루 단위로 옮겨 응답하므로, DB를 고치거나 예약 작업을 돌리지 않아도 구독, 티켓 구매, 종료 단계가 항상 있습니다.
- **API의 DB 계정은 읽기 전용으로 둘 예정입니다.** 코드에 실수가 있어도 데이터를 바꿀 수 없게 하기 위해서입니다. 배포할 때 적용합니다.
- **API 문서는 코드에서 만들고 명세와 비교합니다.** 생성된 문서의 경로, 상태 코드, 필드가 먼저 쓴 [openapi.yaml](specs/001-public-demo/contracts/openapi.yaml)과 다르면 테스트가 실패합니다.
- **로컬 DB는 PGlite를 씁니다.** 계정이나 Docker 없이 PostgreSQL 문법으로 개발하고 테스트합니다.

다른 선택지와 비교한 내용은 [research.md](specs/001-public-demo/research.md)에 있습니다.

## 로컬 실행

Node.js 24가 필요합니다. 계정, 환경 변수, 지갑은 필요 없습니다.

```bash
npm --prefix api ci
npm --prefix vite ci
```

터미널 두 개에서 각각 실행합니다.

```bash
npm --prefix api run dev
```

```bash
npm --prefix vite run dev
```

- 화면: http://localhost:5173
- API 문서: http://localhost:5173/api/docs

테스트와 검사:

```bash
npm --prefix api test
npm --prefix api run typecheck
npm --prefix vite run lint
npm --prefix vite run build
```

## 한계와 다음 단계

- **거래와 추첨은 동작하지 않습니다.** 토큰 생성, 전송, 런치패드 참여 화면은 입력까지 해볼 수 있고, 실행하면 데모 안내가 나옵니다. 종료된 런치패드는 종료로만 표시합니다.
- **스마트 컨트랙트를 그대로 배포하면 안 됩니다.** `vite/contracts`는 2024년 코드 그대로입니다. [Launchpad.sol](vite/contracts/launchpad/Launchpad.sol)의 추첨 결과 입력(`setLotteryResult`)과 판매금 분배(`redemption`)에는 호출자 제한이 없어 누구나 호출할 수 있고, 티켓 가격(`buyTicket`)도 호출자가 넘긴 값을 그대로 씁니다. 다시 쓰려면 권한 검사와 금액 검증부터 고쳐야 합니다.
- **모바일은 볼 수 있는 수준입니다.** 화면 폭에 맞춰 배치가 바뀌지만, 토큰 관리 표는 휴대폰에서 옆으로 밀어서 봅니다.
- **다음 단계**는 Neon, Workers, Vercel 배포와 배포 후 확인입니다.

문서는 Spec Kit으로 작성했습니다: [명세](specs/001-public-demo/spec.md), [설계](specs/001-public-demo/plan.md), [작업 목록](specs/001-public-demo/tasks.md), [확인 방법](specs/001-public-demo/quickstart.md)

## 원본 프로젝트(2024)

- 원본 저장소: [BCS-5/minty-way](https://github.com/BCS-5/minty-way)
- 커밋 작성자(Git 기록 기준): 6luv, FullTimeScam, min8802
- 2024.08.11 권한관리 페이지 디자인 업로드: [develop-shin 브랜치의 pages](https://github.com/BCS-5/minty-way/tree/develop-shin/vite/src/pages)
- 디자인 자료: [노션](https://www.notion.so/likelion/240809-166175ca0a404809ab741c3413097cda)
