# Research: 공개 데모와 조회 서비스

2026-12-31에 공식 문서와 npm의 최신 정보로 확인했다.

## 1. API 문서를 코드와 일치시키는 방법

- **Decision**: `@hono/zod-openapi`로 요청·응답을 정의하고, `@hono/swagger-ui`로 보여준다.
- **Rationale**: 하나의 정의로 입력 검사, 타입, 문서를 함께 만들 수 있어 FR-016을 지키기 쉽다. Hono 5와 Zod 4를 지원한다.
- **Alternatives considered**: YAML을 직접 관리하면 코드와 어긋나기 쉽다. NestJS는 상시 무료 운영 방식과 맞지 않아 제외했다.

## 2. Workers에서 Neon에 연결하는 방법

- **Decision**: `@neondatabase/serverless`의 HTTP 연결과 Drizzle ORM을 쓴다.
- **Rationale**: 요청마다 짧은 조회만 하므로 HTTP 연결로 충분하고, 추가로 설정할 자원이 없다.
- **Alternatives considered**: Cloudflare는 Hyperdrive를 권장한다. 연결 재사용으로 더 빠를 수 있지만 설정과 계정 자원이 늘어난다. 첫 응답이 5초를 넘으면 다시 검토한다.

## 3. 로컬 개발과 테스트용 DB

- **Decision**: PGlite를 쓴다.
- **Rationale**: 계정이나 Docker 없이 실제 PostgreSQL 문법으로 개발하고 테스트할 수 있다.
- **Alternatives considered**: Docker PostgreSQL은 준비가 더 필요하다. SQLite는 운영 DB와 문법이 다르다.

## 4. 화면과 API를 한 주소로 묶는 방법

- **Decision**: Vercel의 외부 주소 rewrite로 `/api/*`를 Workers에 전달한다. 나머지 경로는 `index.html`로 보낸다.
- **Rationale**: CORS 설정과 API용 도메인이 필요 없고, `6luv.dev`의 DNS를 옮기지 않아도 된다. 규칙은 먼저 일치하는 것이 적용되므로 `/api`를 앞에 둔다.
- **Alternatives considered**: `api.` 도메인은 CORS와 DNS 설정이 늘어난다. 화면까지 Workers에 두면 DNS를 Cloudflare로 옮겨야 한다.

## 5. 샘플 런치패드가 모두 종료되지 않게 하는 방법

- **Decision**: 기준 일정을 저장하고, 조회할 때 일정 전체를 하루 단위로 옮긴다. 옮길 대상은 `demo_phase`가 있는 런치패드다.
- **Rationale**: DB를 수정하지 않으므로 조회 전용 계정을 유지할 수 있다. 같은 날에는 일정이 바뀌지 않아 새로고침해도 자연스럽다.
- **Alternatives considered**: 예약 작업으로 날짜를 갱신하면 쓰기 권한이 필요하고, 작업이 멈추면 모두 종료 상태가 된다. 먼 미래의 날짜를 쓰면 남은 시간이 비현실적으로 보인다.

## 6. 금액 표현

- **Decision**: DB는 정수형 `numeric(78,0)`, API는 문자열, 화면은 `BigInt`와 `formatUnits`를 쓴다.
- **Rationale**: 기존 코드는 금액을 일반 숫자로 계산해 약 0.009 ETH를 넘으면 실패했다. 78자리는 이더리움의 가장 큰 정수를 담을 수 있다.
- **Alternatives considered**: 소수나 일반 숫자는 정확도를 잃는다.

## 7. 거래 기능을 막는 방법

- **Decision**: 설정으로 끄지 않고 거래 코드를 화면에서 삭제한다.
- **Rationale**: 설정 실수로 실제 거래가 다시 켜질 가능성을 없앤다. 기존 코드는 git 기록에 남아 있어 나중에 참고할 수 있다.
- **Alternatives considered**: 환경 변수로 끄는 방식은 거래 코드가 배포 파일에 남는다.

## 8. 지갑 연결을 보여주는 방법

- **Decision**: 토큰과 런치패드를 이미 가진 고정된 샘플 지갑과, 방문자의 본인 지갑 중에서 고르게 한다. 본인 지갑은 주소만 읽는다.
- **Rationale**: MetaMask가 없는 면접관도 샘플 지갑으로 전체 화면을 볼 수 있다. MetaMask 연결도 그대로 보여줄 수 있고, 소유자에게만 보이던 버튼도 기존 규칙대로 확인할 수 있다.
- **Alternatives considered**: 본인 지갑만 지원하면 샘플 데이터와 연결되지 않아 마이페이지가 비고 소유자용 버튼도 보이지 않는다. 샘플 지갑만 지원하면 더 단순하지만 실제 지갑을 연결하는 모습을 보여줄 수 없다.

## 9. 넣지 않기로 한 것

- **페이지 나누기**: 샘플이 10개 이하라 필요 없다. 등록 기능을 만들 때 추가한다.
- **호출 제한**: 무료 한도를 넘어도 요금이 아니라 오류가 나므로 1차에서는 뺀다. 공개 후 과도한 요청이 보이면 Workers의 호출 제한을 추가한다.
- **현재 단계 응답**: 화면이 일정으로 남은 시간과 단계를 이미 계산하므로, 같은 값을 API에서 중복해 주지 않는다.
