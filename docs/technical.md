# Minty Way 기술 문서

## 구조

<p align="center">
  <img src="../assets/readme/architecture.svg" width="100%" alt="브라우저가 Vercel의 React 화면에 접속하고, /api 요청은 Cloudflare의 Hono API로 전달되며, Hono가 Sepolia에서 거래를 확인해 Neon PostgreSQL에 저장하는 구조" />
</p>

| 기술 | 고른 이유 |
| :--- | :--- |
| Hono, Cloudflare Workers | 관리할 서버가 없고 무료로 계속 운영할 수 있습니다. |
| Neon PostgreSQL | 한 번에 보내는 짧은 트랜잭션만 쓰므로 연결을 유지하지 않는 HTTP 방식으로 충분합니다. |
| Zod OpenAPI | 정의 하나로 입력 검사와 Swagger 문서를 함께 만듭니다. |
| Vercel | `/api` 요청을 Workers로 전달합니다. 화면과 API의 주소가 같아 CORS 설정이 필요 없습니다. |

화면은 React, TypeScript, Chakra UI로 만들고 API 테스트는 로컬 체인에 실제 컨트랙트를 배포해 Vitest와 PGlite로 실행합니다.

## 해결한 문제

### 다른 사람에게는 빈 화면만 보이던 문제

토큰과 런치패드 목록이 만든 사람의 `localStorage`에만 있었습니다. 목록을 DB로 옮기고, 상세 화면은 URL의 주소로 API를 조회하게 바꿨습니다. 이제 누구에게나 같은 목록이 보이고, 상세 주소도 바로 열립니다.

### 개인키가 브라우저에 노출될 수 있던 문제

운영 지갑의 개인키를 `VITE_` 환경 변수로 받아서, 빌드하면 누구나 볼 수 있는 JS 파일에 들어가는 구조였습니다. 키를 받는 코드를 지우고, 모든 거래를 방문자의 지갑에서 직접 서명하게 했습니다. 컨트랙트를 배포하는 키는 배포하는 컴퓨터에만 있습니다.

### 0.009 ETH가 넘으면 금액이 틀어지는 문제

ETH는 소수점 18자리까지 써서 JavaScript `Number`로는 정확히 계산할 수 없습니다. DB는 `numeric(78)`, 계산은 `BigInt`, API 응답은 문자열로 통일했습니다.

### 화면이 보낸 거래 결과를 믿을 수 없는 문제

화면이 "토큰을 만들었다"고 보낸 값을 그대로 저장하면 누구나 거짓 목록을 만들 수 있습니다. API는 거래 번호만 받고, 이름, 소유자, 잔액은 Sepolia에서 직접 읽습니다. 배포 코드가 이 서비스의 컨트랙트와 다르면 저장하지 않습니다.

### 늦게 도착한 거래가 최신 잔액을 덮어쓰던 문제

거래 두 개의 확인 요청은 순서가 바뀌어 도착할 수 있습니다. 상태를 읽은 블록 번호를 함께 저장하고, 더 새로운 블록일 때만 바꿉니다. 같은 요청을 여러 번 보내도 결과가 같습니다.

### 확인한 뒤에 네트워크가 바뀌는 문제

Sepolia인지 확인한 직후 방문자가 지갑의 네트워크를 바꾸면, 거래가 메인넷으로 나갈 수 있습니다. 거래마다 Sepolia의 체인 번호를 넣어 지갑이 직접 거절하게 했습니다.

### 로컬에서는 되던 다중 전송이 Sepolia에서 실패한 문제

받는 사람 수에 맞춰 가스 한도를 고정했는데, 로컬 체인에서는 충분했지만 실제 Sepolia에서는 새 주소에 보낼 때 가스가 더 들어 거래가 취소됐습니다. 고정값을 없애고, 거래를 보내기 직전에 네트워크에 물어 여유를 20% 더하게 했습니다.

### 화면 용량이 크던 문제

사용하지 않는 코드와 라이브러리를 정리해서 JS 용량이 3,127kB에서 1,628kB로 줄었습니다. 지갑 거래 코드를 다시 넣은 지금은 2,003kB입니다.

## API 목록

| 요청 | 설명 |
| :--- | :--- |
| `GET /api/tokens?q=` | 토큰 목록. 이름, 심볼, 주소로 검색 |
| `GET /api/tokens/{address}` | 토큰 상세. 권한, 보유자, 소셜 링크 포함 |
| `GET /api/launchpads?q=` | 런치패드 목록. 이름, 심볼로 검색 |
| `GET /api/launchpads/{address}` | 런치패드 상세. 일정, 가격, 모집 정보 포함 |
| `GET /api/wallets/{address}/tokens` | 지갑이 보유한 토큰과 수량 |
| `POST /api/transactions` | 끝난 거래를 Sepolia에서 확인해 저장 |
| `PUT /api/tokens/{address}/social-links` | 토큰 소유자가 서명한 소셜 링크로 변경 |

금액과 수량은 최소 단위의 문자열입니다.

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
    integer synced_block "읽은 블록"
  }
  launchpads {
    char(42) token_address PK, FK
    char(42) address "런치패드 컨트랙트"
    numeric(78) target_amount_wei
    integer winning_tickets
    timestamptz subscription_start_at
    integer synced_block "읽은 블록"
  }
  token_holders {
    char(42) token_address PK, FK
    char(42) holder_address PK
    numeric(78) balance "최소 단위"
    integer synced_block "읽은 블록"
  }
  social_links {
    char(42) token_address PK, FK
    link_type type PK
    text url
  }
```

전체 열과 제약 조건은 [schema.ts](../api/src/db/schema.ts)에 있습니다.

## 설계 문서

API는 GitHub Spec Kit으로 명세를 먼저 쓰고 구현했습니다.

- [기능 명세](../specs/001-public-demo/spec.md)
- [설계](../specs/001-public-demo/plan.md)
- [기술을 고른 이유와 다른 선택지](../specs/001-public-demo/research.md)
- [작업 목록](../specs/001-public-demo/tasks.md)
- [Sepolia 명세](../specs/004-sepolia/spec.md)

## 스마트 컨트랙트

화면의 모든 실행 버튼은 Sepolia에 배포한 컨트랙트를 호출합니다. 토큰과 런치패드는 방문자의 지갑이 하나씩 배포하고, 다중 전송 컨트랙트는 함께 씁니다. 컨트랙트에서 찾은 취약점 7개는 공격을 테스트로 재현한 뒤 고쳤습니다. 내용은 [컨트랙트 보안 명세](../specs/002-contract-security/spec.md)에 있습니다.

추첨 결과는 런치패드를 연 사람이 입력하므로, 추첨이 공정했는지는 컨트랙트가 보장하지 않습니다. 외부 보안 감사는 받지 않았습니다.
