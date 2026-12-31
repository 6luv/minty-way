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

## Minty Way란?

Minty Way는 코드를 몰라도 ERC-20 토큰을 만들고 판매할 수 있는 웹 서비스입니다.

이더리움에서 토큰을 발행하려면 보통 Solidity로 스마트 컨트랙트를 작성하고 직접 배포해야 합니다. 발행한 뒤에도 권한을 관리하고, 여러 사람에게 나눠주고, 투자자를 모으려면 매번 다른 도구를 찾아야 합니다. Minty Way는 이 과정을 하나로 모았습니다. 필요한 기능을 고르고 이름과 발행량만 입력하면 되고, 이후의 관리와 판매도 같은 화면에서 이어집니다.

이 저장소에는 React로 만든 화면, 토큰과 런치패드 정보를 제공하는 Hono API, 토큰 발행과 판매에 쓰는 Solidity 컨트랙트가 들어 있습니다. 공개된 서비스는 가상의 샘플 데이터로 동작하며, 실제 거래는 일어나지 않습니다.

## 주요 기능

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

## 사용해 보기

지갑이나 설치할 프로그램 없이 브라우저에서 바로 둘러볼 수 있습니다.

1. [Minty Way](https://mintyway.6luv.dev)에 접속합니다.
2. **지갑 연결**을 누르고 **샘플 지갑으로 둘러보기**를 고릅니다.
3. **런치패드**에서 구독하고 티켓을 사거나, **토큰 생성**에서 토큰을 만들어 봅니다.
4. **마이페이지**와 **토큰 관리**에서 바뀐 내용을 확인합니다.

샘플 지갑으로 실행한 내용은 24시간 동안 저장되고 다른 사람에게는 보이지 않습니다. 언제든 지갑 메뉴에서 처음 상태로 되돌릴 수 있습니다.

이미 쓰는 지갑이 있다면 **본인 지갑 연결**도 할 수 있습니다. 이때 지갑 주소는 서버로 보내지 않습니다.

## 개발자를 위한 안내

![브라우저가 Vercel의 React 화면에 접속하고, /api 요청은 Cloudflare의 Hono API로 전달되며, Hono가 Neon PostgreSQL을 조회하는 구조](assets/readme/architecture.svg)

- [vite](vite): React와 Chakra UI로 만든 화면
- [api](api): Hono로 만든 API. 샘플 조회와 방문자별 체험 공간을 제공하고, 입력 검사와 Swagger 문서를 하나의 정의로 만듭니다.
- [vite/contracts](vite/contracts): 토큰, 멀티센더, 런치패드 컨트랙트

개발하면서 해결한 문제는 다음과 같습니다. 자세한 내용은 [기술 문서](docs/technical.md#해결한-문제)에 있습니다.

- **데이터 공유:** 만든 사람의 브라우저에만 저장되던 목록을 DB로 옮겨 누구나 볼 수 있게 했습니다.
- **개인키 보호:** 개인키가 브라우저에 노출될 수 있는 구조를 없애고, 화면에서 거래 코드를 지웠습니다.
- **금액 정확도:** JavaScript 숫자로는 틀어지는 ETH 금액을 `BigInt`와 문자열로 정확하게 처리했습니다.
- **동시 요청:** 같은 잔액을 쓰는 요청이 한꺼번에 와도 한도를 넘지 않게 했습니다. 잔액 100에서 30씩 20번 동시에 보내면 3번만 성공합니다.
- **방문자 분리:** 로그인 없이도 방문자마다 자기 데이터만 보고 바꾸게 했습니다.
- **항상 진행 중인 샘플:** 시간이 지나도 런치패드가 모두 종료되지 않도록, 조회할 때 일정을 옮겨서 응답합니다.

## 관련 문서

- [서비스](https://mintyway.6luv.dev)
- [API 문서(Swagger)](https://mintyway.6luv.dev/api/docs)
- [기술 문서](docs/technical.md)
- [기능 명세](specs/001-public-demo/spec.md)
- [ERD와 데이터 모델](specs/001-public-demo/data-model.md)
- [체험 공간 설계](specs/003-demo-workspace/plan.md)
