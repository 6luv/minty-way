<p align="center">
  <img src="vite/public/mintyWay/MintyWay_logo_500x500.webp" alt="Minty Way 로고" width="180" />
</p>

<h1 align="center">Minty Way</h1>

<p align="center">
  <b>ERC-20 토큰 생성 + 권한 관리 + 런치패드(토큰 판매)를 둘러보는 Web3 서비스 데모</b><br />
  서비스: <a href="https://mintyway.6luv.dev"><b>https://mintyway.6luv.dev</b></a> · API 문서: <a href="https://mintyway.6luv.dev/api/docs"><b>/api/docs</b></a>
</p>

<p align="center">
  토큰과 런치패드는 모두 가상의 샘플이며, 실제 거래는 일어나지 않습니다.
</p>

---

## 서비스 소개

2024년에 만든 dApp은 토큰과 런치패드 정보가 **만든 사람의 브라우저에만 저장**되어, 다른 사람이 열면 빈 화면이었습니다. 조회 API와 DB를 새로 만들어 **누구나 지갑 없이 같은 데이터를 볼 수 있게** 개선했습니다. 다음 네 가지 원칙([프로젝트 원칙](.specify/memory/constitution.md))을 중심으로 설계했습니다.

1. **실제 자산을 움직이지 않는 데모**: 전송, 서명, 네트워크 변경 코드를 화면에서 모두 제거했습니다. 거래 버튼을 누르면 데모 안내만 나옵니다.
2. **지갑 없이도 볼 수 있는 화면**: 샘플 지갑으로 토큰을 가진 사용자의 화면을 체험합니다. 본인 지갑을 연결하면 주소만 읽고, 그 주소는 서버로 보내지 않습니다.
3. **정확한 금액 처리**: DB는 `numeric(78)`, 계산은 `BigInt`, 응답은 문자열을 써서 큰 금액도 오차 없이 다룹니다.
4. **명세와 일치하는 API**: 코드에서 만든 Swagger 문서가 먼저 쓴 명세([openapi.yaml](specs/001-public-demo/contracts/openapi.yaml))와 다르면 테스트가 실패합니다.

---

## 주요 화면

| 홈 | 런치패드 목록 |
| :---: | :---: |
| <img src="docs/images/home.jpg" alt="홈 화면" /> | <img src="docs/images/launchpads.jpg" alt="런치패드 목록 화면" /> |
| **런치패드 상세** | **토큰 상세** |
| <img src="docs/images/launchpad-detail.jpg" alt="런치패드 상세 화면" /> | <img src="docs/images/token-detail.jpg" alt="토큰 상세 화면" /> |

---

## 저장소 구성 (Spec-Driven Development)

GitHub **Spec Kit** 절차로 명세(`specs`)를 먼저 쓰고, API(`api`)와 화면(`vite`)을 구현했습니다.

| 폴더 | 역할 및 핵심 기술 | 주요 문서 및 경로 |
| :--- | :--- | :--- |
| [**specs**](specs/001-public-demo) | 기능 명세, 설계, ERD, API 계약, 작업 목록 | [`spec.md`](specs/001-public-demo/spec.md), [`plan.md`](specs/001-public-demo/plan.md), [`data-model.md`](specs/001-public-demo/data-model.md) |
| [**api**](api) | TypeScript, Hono, Zod, Drizzle ORM, Cloudflare Workers, Vitest 테스트(64건) | [`src/`](api/src), [`tests/`](api/tests), [`drizzle/`](api/drizzle) |
| [**vite**](vite) | React 18, Vite 5, Chakra UI, 화면 폭에 맞춘 배치 | [`src/`](vite/src) |
| [**vite/contracts**](vite/contracts) | 2024년 스마트 컨트랙트(Solidity). 데모에서는 사용하지 않음 | [`Launchpad.sol`](vite/contracts/launchpad/Launchpad.sol) |

---

## 시스템 아키텍처

```mermaid
flowchart LR
  USER["브라우저"]

  subgraph Vercel["Vercel (mintyway.6luv.dev)"]
    WEB["React 화면"]
    PROXY["/api 요청 전달"]
  end

  subgraph CF["Cloudflare Workers"]
    HONO["Hono 조회 API + Swagger"]
  end

  subgraph Neon["Neon"]
    PG[("PostgreSQL")]
  end

  LOCAL["로컬 명령<br/>테이블 생성, 샘플 입력"]

  USER --> WEB
  USER --> PROXY --> HONO
  HONO -->|"조회 전용 계정"| PG
  LOCAL --> PG
```

- **주소 하나로 운영**: 브라우저는 `mintyway.6luv.dev`만 쓰고 Vercel이 `/api`를 Workers로 전달하므로 CORS 설정이 필요 없습니다.
- **조회 전용 DB 계정**: 코드에 실수가 있어도 데이터를 바꿀 수 없도록 설계했습니다.
- **날짜가 지나도 유지되는 샘플**: 저장된 일정을 조회할 때 하루 단위로 옮겨, 구독, 티켓 구매, 종료 단계가 항상 있습니다.

다른 선택지와 비교한 내용은 [research.md](specs/001-public-demo/research.md)에 있습니다.

---

## API

모두 로그인 없이 쓰는 조회 요청입니다.

| 요청 | 설명 |
| :--- | :--- |
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 샘플 토큰과 수량 |

오류는 모두 같은 형식입니다. 잘못된 주소(`400`)와 없는 데이터(`404`)를 구분하고, 서버 오류(`500`)의 원인은 로그에만 남깁니다.

```json
{ "error": { "code": "TOKEN_NOT_FOUND", "message": "토큰을 찾을 수 없습니다." } }
```

<details>
<summary><b>Swagger 화면 보기</b></summary>
<br />
<img src="docs/images/swagger.jpg" alt="Swagger API 문서 화면" />
</details>

---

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

---

## 개선 전후

| 문제 | 해결 |
| :--- | :--- |
| 토큰과 런치패드 목록이 만든 사람의 브라우저(`localStorage`)에만 있어 다른 사람은 볼 수 없었음 | DB와 조회 API를 만들어 모두 같은 데이터를 봄 |
| 토큰 상세 주소를 바로 열면 흰 화면이 나옴 | 이전 화면이 넘긴 값 대신 URL의 주소로 조회 |
| 운영 지갑 개인키를 화면의 환경 변수(`VITE_`)로 받아, 빌드하면 브라우저 파일에 들어가는 구조 | 개인키를 쓰는 코드를 화면에서 삭제 |
| 다중 전송이 방문자의 메인넷(Arbitrum One) 자산을 실제로 보낼 수 있었음 | 거래 코드를 삭제하고 데모 안내로 변경 |
| 금액을 `Number`로 계산해 약 0.009 ETH를 넘으면 실패 | DB는 `numeric(78)`, 계산은 `BigInt`, 응답은 문자열 |
| 화면 JS 번들 3,127kB | 1,628kB |

---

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

---

## 한계

- **거래와 추첨은 동작하지 않습니다.** 토큰 생성, 전송, 런치패드 참여 화면은 입력까지 해볼 수 있고, 실행하면 데모 안내가 나옵니다. 종료된 런치패드는 종료로만 표시합니다.
- **스마트 컨트랙트를 그대로 배포하면 안 됩니다.** `vite/contracts`는 2024년 코드 그대로입니다. [Launchpad.sol](vite/contracts/launchpad/Launchpad.sol)의 추첨 결과 입력(`setLotteryResult`)과 판매금 분배(`redemption`)에는 호출자 제한이 없어 누구나 호출할 수 있고, 티켓 가격(`buyTicket`)도 호출자가 넘긴 값을 그대로 씁니다. 다시 쓰려면 권한 검사와 금액 검증부터 고쳐야 합니다.
- **모바일은 볼 수 있는 수준입니다.** 화면 폭에 맞춰 배치가 바뀌지만, 토큰 관리 표는 휴대폰에서 옆으로 밀어서 봅니다.

---

## 팀원 및 기능 분담

2024년에 3명이 만든 프로젝트를 2026년에 `@6luv`가 개선했습니다. 2024년 담당 기능은 Git 커밋 기록을 기준으로 정리했습니다.

| 팀원 | 2024년 담당 기능 | 2026년 개선 |
| :--- | :--- | :--- |
| [`@6luv`](https://github.com/6luv) | 런치패드 컨트랙트와 화면(구독, 티켓, 추첨, 분배), 토큰 생성, 토큰 상세, 마이페이지, 공통 화면 구성 | 명세와 설계, 조회 API와 DB, Swagger, 테스트, 화면의 API 연결과 배치 개선 |
| `@FullTimeScam` | 토큰 권한 컨트랙트(발행, 소각, 동결, 복구, 소유자 변경), 권한 관리 화면 | - |
| `@min8802` | 다중 전송 화면과 컨트랙트 연결, 엑셀·CSV·TXT 업로드, 검색 | - |
