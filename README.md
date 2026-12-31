<p align="center">
  <img src="vite/public/mintyWay/MintyWay_logo_500x500.webp" alt="Minty Way 로고" width="180" />
</p>

<h1 align="center">Minty Way</h1>

<p align="center">
  <b>코드를 몰라도 ERC-20 토큰을 만들고, 관리하고, 판매할 수 있는 Web3 서비스</b><br />
  서비스: <a href="https://mintyway.6luv.dev"><b>https://mintyway.6luv.dev</b></a> · API 문서: <a href="https://mintyway.6luv.dev/api/docs"><b>/api/docs</b></a>
</p>

---

## 서비스 소개

토큰을 직접 발행하려면 스마트 컨트랙트를 작성하고 배포해야 합니다. Minty Way는 이 과정을 화면에서 할 수 있게 만든 서비스입니다.

- **토큰 생성**: 필요한 기능에 따라 Meme, Basic, Pro 중 하나를 골라 ERC-20 토큰을 만듭니다.
- **권한 관리**: 추가 발행, 소각, 동결, 블랙리스트, 복구, 소유자 변경을 토큰별로 관리합니다.
- **멀티센더**: 여러 지갑에 토큰을 한 번에 보냅니다.
- **런치패드**: 구독, 티켓 구매, 추첨, 분배 순서로 토큰을 판매합니다.

2024년에 팀으로 만들었고, 2026년에 백엔드를 추가해 **지갑 없이도 볼 수 있는 데모**로 바꿨습니다. 데모의 토큰은 모두 가상이며, 거래 버튼을 눌러도 실제 거래는 일어나지 않습니다.

---

## 주요 화면

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/home.jpg" alt="홈 화면" /><br /><b>홈</b><br />서비스 소개와 샘플 토큰 목록</td>
    <td width="50%" valign="top"><img src="docs/images/token-detail.jpg" alt="토큰 상세 화면" /><br /><b>토큰 상세</b><br />발행량, 보유량, 권한, 진행 중인 런치패드</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/permissions.jpg" alt="권한 관리 화면" /><br /><b>권한 관리</b><br />토큰마다 켜져 있는 권한을 확인하고 관리</td>
    <td width="50%" valign="top"><img src="docs/images/multisender.jpg" alt="멀티센더 화면" /><br /><b>멀티센더</b><br />여러 주소와 수량을 한 번에 입력. 엑셀, CSV, TXT 업로드 지원</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/launchpads.jpg" alt="런치패드 목록 화면" /><br /><b>런치패드 목록</b><br />진행 단계와 남은 시간</td>
    <td width="50%" valign="top"><img src="docs/images/launchpad-detail.jpg" alt="런치패드 상세 화면" /><br /><b>런치패드 상세</b><br />일정, 티켓 가격, 모집 목표</td>
  </tr>
</table>

---

## 시스템 아키텍처

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png" />
  <img src="docs/images/architecture.png" alt="브라우저가 Vercel의 React 화면에 접속하고, Vercel이 /api 요청을 Cloudflare의 Hono API로 전달하며, Hono가 Neon PostgreSQL을 조회하는 구조" />
</picture>

- 브라우저는 주소 하나만 사용합니다. Vercel이 `/api` 요청을 Cloudflare Workers로 전달해서 CORS 설정이 필요 없습니다.
- API는 조회만 합니다. DB 계정에도 조회 권한만 주어, 코드에 실수가 있어도 데이터가 바뀌지 않게 설계했습니다.
- MetaMask를 연결하면 지갑 주소만 화면에 표시하고, 서버로는 보내지 않습니다.

| 구분 | 기술 |
| :--- | :--- |
| 화면 | React 18, TypeScript, Vite, Chakra UI |
| API | Hono, Zod, Drizzle ORM, Swagger UI, Cloudflare Workers |
| DB | PostgreSQL (Neon) |
| 테스트 | Vitest 64개, 테스트용 DB는 PGlite |
| 컨트랙트 | Solidity (2024년 코드, 데모에서는 사용하지 않음) |

---

## 2026년에 개선한 것

**1. 다른 사람에게는 빈 화면이 보이던 문제**<br />
토큰과 런치패드 목록이 만든 사람의 브라우저(`localStorage`)에만 저장되어 있었습니다. DB와 조회 API를 만들어 누구나 같은 데이터를 보게 했습니다.

**2. 운영 지갑의 개인키가 노출될 수 있던 구조**<br />
개인키를 화면의 환경 변수(`VITE_`)로 받아서, 빌드하면 브라우저 파일에 그대로 들어가는 구조였습니다. 개인키를 쓰는 코드를 화면에서 모두 지웠습니다.

**3. 방문자의 실제 자산이 전송될 수 있던 문제**<br />
멀티센더가 메인넷(Arbitrum One)에 연결되어 있었습니다. 전송과 서명 코드를 지우고, 버튼을 누르면 데모 안내가 나오게 했습니다.

**4. 큰 금액을 계산하지 못하던 문제**<br />
금액을 `Number`로 계산해서 약 0.009 ETH만 넘어도 실패했습니다. DB는 `numeric(78)`, 계산은 `BigInt`, API 응답은 문자열로 바꿔 오차 없이 처리합니다.

**5. 시간이 지나면 모든 런치패드가 종료되는 문제**<br />
샘플 일정이 고정되어 있으면 언젠가 전부 종료로 보입니다. 조회할 때 일정을 하루 단위로 옮겨서, 구독 중, 티켓 구매 중, 종료 상태를 항상 볼 수 있습니다.

쓰지 않는 코드와 라이브러리도 정리해 화면의 JS 용량을 3,127kB에서 1,628kB로 줄였습니다.

---

## API

| 요청 | 설명 |
| :--- | :--- |
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 샘플 토큰과 수량 |

금액과 수량은 최소 단위의 문자열로 응답합니다. Swagger 문서는 코드에서 자동으로 만들어지고, 먼저 작성한 [API 명세](specs/001-public-demo/contracts/openapi.yaml)와 다르면 테스트가 실패합니다.

<details>
<summary><b>Swagger 화면 보기</b></summary>
<br />
<img src="docs/images/swagger.jpg" alt="Swagger API 문서 화면" />
</details>

---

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

주요 열만 표시했습니다. 전체 열과 제약 조건은 [data-model.md](specs/001-public-demo/data-model.md)에 있습니다.

---

## 폴더 구조와 개발 문서

```text
minty-way/
├── api/              조회 API, 테이블 생성 SQL, 테스트
├── vite/             화면
│   └── contracts/    2024년 스마트 컨트랙트
├── specs/            2026년 개선 작업의 명세와 설계
└── docs/images/      README 이미지
```

2026년 개선 작업은 GitHub Spec Kit을 사용해 명세, 설계, 작업 목록, 구현 순서로 진행했습니다.

[기능 명세](specs/001-public-demo/spec.md) · [설계](specs/001-public-demo/plan.md) · [기술 선택 이유](specs/001-public-demo/research.md) · [작업 목록](specs/001-public-demo/tasks.md)

---

## 한계

- 토큰 생성, 전송, 추첨은 실제로 실행되지 않고 입력까지만 해볼 수 있습니다.
- 2024년 컨트랙트는 그대로 배포하면 안 됩니다. [Launchpad.sol](vite/contracts/launchpad/Launchpad.sol)의 추첨 결과 입력과 판매금 분배를 누구나 호출할 수 있고, 티켓 가격도 호출한 사람이 넘긴 값을 그대로 사용합니다.
- 휴대폰에서도 볼 수 있지만, 토큰 관리 표는 옆으로 밀어서 봐야 합니다.

---

## 팀원 및 기능 분담

| 팀원 | 2024년 담당 기능 | 2026년 개선 |
| :--- | :--- | :--- |
| [`@6luv`](https://github.com/6luv) | 런치패드 컨트랙트와 화면(구독, 티켓, 추첨, 분배), 토큰 생성, 토큰 상세, 마이페이지, 공통 화면 구성 | 명세와 설계, 조회 API와 DB, Swagger, 테스트, 화면의 API 연결과 배치 개선 |
| `@FullTimeScam` | 토큰 권한 컨트랙트(발행, 소각, 동결, 복구, 소유자 변경), 권한 관리 화면 | - |
| `@min8802` | 멀티센더 화면과 컨트랙트 연결, 엑셀·CSV·TXT 업로드, 검색 | - |
