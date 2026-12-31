<img src="docs/images/banner.png" alt="Minty Way. 토큰을 만들고, 관리하고, 판매까지 한 곳에서" width="100%" />

<p align="center">
  스마트 컨트랙트를 몰라도 ERC-20 토큰을 발행하고 판매할 수 있는 웹 서비스입니다.
</p>

<p align="center">
  <a href="https://mintyway.6luv.dev"><b>서비스 보기</b></a> ·
  <a href="https://mintyway.6luv.dev/api/docs"><b>API 문서</b></a>
</p>

2024년에 3명이 만든 dApp을 2026년에 혼자 다시 고쳤습니다. 원래는 백엔드가 없어 만든 사람의 브라우저에서만 데이터가 보였는데, 조회 API와 DB를 붙여 지갑이 없는 사람도 바로 둘러볼 수 있게 했습니다.

| | 맡은 일 |
| :--- | :--- |
| 2024년, 팀 3명 | 런치패드 컨트랙트와 화면, 토큰 생성, 토큰 상세, 마이페이지 |
| 2026년, 혼자 | API와 DB 설계, 구현, 테스트 64개, 화면 연결, 보안 문제 정리 |

## 주요 기능

### 토큰 생성

Meme, Basic, Pro 중 하나를 고르고 이름과 발행량을 입력합니다. 종류에 따라 추가 발행, 소각, 동결 같은 기능이 달라집니다.

<img src="docs/images/create-token.gif" alt="토큰 생성 시연" width="100%" />

### 권한 관리

토큰에 어떤 권한이 남아 있는지 보고, 필요 없는 권한은 없앨 수 있습니다.

<img src="docs/images/permissions.gif" alt="권한 관리 시연" width="100%" />

### 멀티센더

여러 지갑에 한 번에 보냅니다. 받는 사람이 많으면 엑셀, CSV, TXT 파일로 올립니다.

<img src="docs/images/multisender.gif" alt="멀티센더 시연" width="100%" />

### 런치패드

구독, 티켓 구매, 추첨, 분배 순서로 토큰을 판매합니다. 단계별 일정과 남은 시간을 보여줍니다.

<img src="docs/images/launchpad.gif" alt="런치패드 시연" width="100%" />

> 공개 데모라서 토큰은 모두 가상이고, 전송이나 구매 버튼을 눌러도 거래는 일어나지 않습니다.

## 구조

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png" />
  <img src="docs/images/architecture.png" alt="브라우저가 Vercel의 React 화면에 접속하고, Vercel이 /api 요청을 Cloudflare의 Hono API로 전달하며, Hono가 Neon PostgreSQL을 조회하는 구조" />
</picture>

| 기술 | 고른 이유 |
| :--- | :--- |
| Hono, Cloudflare Workers | 포트폴리오라 언제 열어도 켜져 있어야 했습니다. 무료로 계속 운영할 수 있는 조합을 골랐습니다. |
| Neon PostgreSQL | 요청마다 짧은 조회만 하므로, 연결을 유지하지 않는 HTTP 방식으로 충분했습니다. |
| Vercel에서 `/api` 전달 | API 도메인을 따로 두면 CORS와 DNS 설정이 늘어나서, 화면과 같은 주소로 묶었습니다. |
| Zod OpenAPI | 정의 하나로 입력 검사와 Swagger 문서를 같이 만들어, 코드와 문서가 어긋나지 않습니다. |

화면은 React, TypeScript, Chakra UI로, 테스트는 Vitest와 PGlite로 작성했습니다.

## 고치면서 해결한 문제

### 만든 사람에게만 데이터가 보였다

토큰과 런치패드 목록이 `localStorage`에 저장되어 있었습니다. 다른 사람이 접속하면 빈 화면이 나왔고, 토큰 상세 주소를 직접 열면 흰 화면이 나왔습니다. 목록을 DB로 옮기고, 상세 화면은 이전 페이지가 넘겨준 값 대신 URL의 주소로 API를 조회하게 바꿨습니다.

### 개인키가 브라우저에 노출될 수 있었다

운영 지갑의 개인키를 `VITE_` 환경 변수로 받고 있었습니다. 이 값은 빌드하면 누구나 볼 수 있는 JS 파일에 들어갑니다. 멀티센더도 메인넷에 연결되어 방문자의 실제 ETH가 나갈 수 있었습니다.

환경 변수로 기능만 끌 수도 있었지만, 설정을 한 번 잘못하면 다시 켜집니다. 그래서 거래 코드를 화면에서 아예 지웠습니다. API가 쓰는 DB 계정도 조회만 할 수 있게 설계했습니다.

### 0.009 ETH만 넘어도 계산이 실패했다

ETH의 최소 단위는 소수점 18자리라, 0.01 ETH만 되어도 JavaScript `Number`가 정확히 다루는 범위를 넘습니다. DB는 `numeric(78)`, 계산은 `BigInt`, API 응답은 문자열로 통일했습니다.

### 시간이 지나면 모든 런치패드가 종료된다

샘플 일정을 고정하면 며칠 뒤에는 전부 종료 상태가 됩니다. 매일 날짜를 고치는 예약 작업도 생각했지만, 쓰기 권한이 필요하고 작업이 멈추면 똑같은 문제가 생깁니다. 대신 DB는 그대로 두고, 조회할 때 일정을 하루 단위로 옮겨서 응답합니다.

사용하지 않는 코드와 라이브러리도 정리해서 화면의 JS 용량이 3,127kB에서 1,628kB로 줄었습니다.

## 더 보기

<details>
<summary><b>API 목록</b></summary>
<br />

| 요청 | 설명 |
| :--- | :--- |
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 샘플 토큰과 수량 |

금액과 수량은 최소 단위의 문자열입니다.

</details>

<details>
<summary><b>ERD</b></summary>
<br />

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

전체 열과 제약 조건은 [data-model.md](specs/001-public-demo/data-model.md)에 있습니다.

</details>

<details>
<summary><b>설계 문서</b></summary>
<br />

2026년 작업은 GitHub Spec Kit으로 명세를 먼저 쓰고 진행했습니다.

- [기능 명세](specs/001-public-demo/spec.md)
- [설계](specs/001-public-demo/plan.md)
- [기술을 고른 이유와 다른 선택지](specs/001-public-demo/research.md)
- [작업 목록](specs/001-public-demo/tasks.md)

</details>

## 아직 남은 것

- 2024년 컨트랙트는 그대로 배포하면 안 됩니다. [Launchpad.sol](vite/contracts/launchpad/Launchpad.sol)의 추첨 결과 입력과 판매금 분배를 누구나 호출할 수 있습니다. 거래 기능을 다시 켜려면 여기부터 고쳐야 합니다.
- 휴대폰에서는 토큰 관리 표를 옆으로 밀어서 봐야 합니다.

## 2024년 팀원

| 팀원 | 담당 |
| :--- | :--- |
| [@6luv](https://github.com/6luv) | 런치패드, 토큰 생성, 토큰 상세, 마이페이지 |
| `@FullTimeScam` | 토큰 권한 컨트랙트, 권한 관리 화면 |
| `@min8802` | 멀티센더, 파일 업로드, 검색 |
