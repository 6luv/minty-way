# Minty Way

[![Minty Way. 코드 없이 ERC-20 토큰을 만들고 판매하는 서비스](assets/readme/hero.png)](https://mintyway.6luv.dev)

<p align="center"><b>토큰 생성부터 관리, 전송, 판매까지 한 곳에서</b></p>

[![React](https://img.shields.io/badge/React-18-087EA4?logo=react&logoColor=white)](vite/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](vite/tsconfig.json)
[![Hono](https://img.shields.io/badge/Hono-5-E36002?logo=hono&logoColor=white)](api/package.json)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)](api/wrangler.jsonc)
[![Neon](https://img.shields.io/badge/Neon-PostgreSQL-4169E1?logo=postgresql&logoColor=white)](specs/001-public-demo/data-model.md)
[![Solidity](https://img.shields.io/badge/Solidity-363636?logo=solidity&logoColor=white)](vite/contracts)
[![Swagger](https://img.shields.io/badge/API-Swagger-85EA2D?logo=swagger&logoColor=black)](https://mintyway.6luv.dev/api/docs)

## 소개

Minty Way는 코드를 몰라도 ERC-20 토큰을 만들고 판매할 수 있는 웹 서비스입니다.

이더리움에서 토큰을 발행하려면 보통 Solidity로 스마트 컨트랙트를 작성하고 직접 배포해야 합니다. 발행한 뒤에도 권한을 관리하고, 여러 사람에게 나눠주고, 투자자를 모으려면 매번 다른 도구를 찾아야 합니다. Minty Way는 이 과정을 하나로 모았습니다. 필요한 기능을 고르고 이름과 발행량만 입력하면 되고, 이후의 관리와 판매도 같은 화면에서 이어집니다.

이 저장소에는 React로 만든 화면, 토큰과 런치패드 정보를 제공하는 Hono API, 토큰 발행과 판매에 쓰는 Solidity 컨트랙트가 들어 있습니다. 모든 거래는 이더리움의 테스트 네트워크인 Sepolia에서 일어나며, 실제 돈은 쓰지 않습니다.

## 기능

![토큰 생성, 권한 관리, 멀티센더, 런치패드의 실제 화면](assets/readme/showcase.png)

### 토큰 생성

용도에 맞는 토큰을 고르고 이름, 심볼, 발행량을 입력합니다.

| 종류 | 알맞은 용도 | 추가 발행, 소각 권한을 따로 관리 | 동결, 블랙리스트, 복구 |
| :--- | :--- | :---: | :---: |
| **Meme** | 간단한 설정으로 빠르게 만들 때 | - | - |
| **Basic** | 발행량을 직접 조절하고 싶을 때 | O | - |
| **Pro** | 계정 단위의 보안 기능까지 필요할 때 | O | O |

### 권한 관리

토큰마다 어떤 권한이 남아 있는지 한눈에 보여줍니다. 더 이상 필요 없는 권한은 없앨 수 있고, 없앤 권한은 되돌릴 수 없다는 점을 먼저 알려줍니다.

### 멀티센더

여러 지갑에 서로 다른 수량을 한 번에 보냅니다. 주소를 하나씩 입력하거나, 받는 사람이 많으면 엑셀, CSV, TXT 파일로 올립니다.

### 런치패드

새 토큰을 공개하고 구매자를 모읍니다. 구독, 티켓 구매, 추첨, 분배 순서로 진행되며 단계별 일정과 남은 시간을 보여줍니다.

## 사용 방법

토큰과 런치패드는 지갑 없이도 둘러볼 수 있습니다. 직접 실행하려면 MetaMask 같은 지갑이 필요합니다.

1. [Minty Way](https://mintyway.6luv.dev)에 접속합니다.
2. **지갑 연결**을 누르고 네트워크를 Sepolia로 바꿉니다.
3. 가스비로 쓸 테스트 ETH가 없으면 연결 창의 링크에서 무료로 받습니다.
4. **토큰 생성**에서 토큰을 만들거나, **런치패드**에서 구독하고 티켓을 삽니다.

만든 토큰과 런치패드는 모두에게 보입니다. 블록체인에 남은 기록은 지울 수 없습니다.

## 구조

![브라우저가 Vercel의 React 화면에 접속하고, /api 요청은 Cloudflare의 Hono API로 전달되며, Hono가 Sepolia에서 거래를 확인해 Neon PostgreSQL에 저장하는 구조](assets/readme/architecture.svg)

- [vite](vite): React와 Chakra UI로 만든 화면
- [api](api): Hono로 만든 API. Sepolia에서 끝난 거래를 확인해 저장하고 조회합니다. 입력 검사와 Swagger 문서를 하나의 정의로 만듭니다.
- [vite/contracts](vite/contracts): 토큰, 멀티센더, 런치패드 컨트랙트
- [vite/src/chain](vite/src/chain): 화면과 API가 함께 쓰는 거래 코드와 배포 주소

## 기술

| 영역 | 기술 |
| :--- | :--- |
| 컨트랙트 | Solidity, Hardhat, OpenZeppelin |
| API | Hono 5, Zod, Drizzle ORM |
| DB | PostgreSQL(Neon) |
| 화면 | React 18, TypeScript, Chakra UI, ethers |
| 테스트 | Vitest |
| 배포 | Vercel, Cloudflare Workers |

## 컨트랙트

Sepolia에 배포한 공용 컨트랙트입니다. 토큰과 런치패드는 만들 때마다 새 주소로 배포됩니다.

| 컨트랙트 | 주소 |
| :--- | :--- |
| 포인트 관리 | [`0x570C9A03b08FA64B0a52c385116AE22f4DaFf71e`](https://sepolia.etherscan.io/address/0x570C9A03b08FA64B0a52c385116AE22f4DaFf71e) |
| 다중 전송 | [`0x083b4428DC06490bc6D39AE293D54cAf00bC1A17`](https://sepolia.etherscan.io/address/0x083b4428DC06490bc6D39AE293D54cAf00bC1A17) |

## 문제 해결

자세한 내용은 [기술 문서](docs/technical.md#해결한-문제)에 있습니다.

- **데이터 공유:** 만든 사람의 브라우저에만 저장되던 목록을 DB로 옮겨 누구나 볼 수 있게 했습니다.
- **개인키 보호:** 개인키가 브라우저에 노출될 수 있는 구조를 없애고, 모든 거래를 방문자의 지갑에서 직접 서명하게 했습니다.
- **금액 정확도:** JavaScript 숫자로는 틀어지는 ETH 금액을 `BigInt`와 문자열로 정확하게 처리했습니다.
- **거래 검증:** 화면이 보낸 값을 믿지 않고, 거래 번호로 Sepolia에서 직접 읽은 내용만 저장합니다.
- **순서가 바뀐 거래:** 늦게 도착한 옛 거래가 최신 잔액을 덮어쓰지 않게 했습니다.
- **잘못된 네트워크:** 거래마다 체인 번호를 넣어, 확인한 뒤에 네트워크가 바뀌어도 지갑이 거절합니다.

## 문서

- [서비스](https://mintyway.6luv.dev)
- [API 문서(Swagger)](https://mintyway.6luv.dev/api/docs)
- [기술 문서](docs/technical.md)
- [기능 명세](specs/001-public-demo/spec.md)
- [ERD와 데이터 모델](specs/001-public-demo/data-model.md)
- [Sepolia 명세](specs/004-sepolia/spec.md)
