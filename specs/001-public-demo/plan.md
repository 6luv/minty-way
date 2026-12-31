# Implementation Plan: 공개 데모와 조회 서비스

**Branch**: `feat/spec-kit` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-public-demo/spec.md`

## Summary

토큰과 런치패드를 조회하는 읽기 전용 API를 새로 만들고, 기존 화면이 브라우저 저장소와 블록체인 대신 이 API를 쓰게 한다. 거래를 일으키는 코드는 화면에서 제거하고 데모 안내로 바꾼다. API 문서는 요청·응답 정의에서 자동으로 생성하고 `/api/docs`에 공개한다(FR-015, FR-016).

- 기술 선택의 이유: [research.md](research.md)
- ERD와 데이터 규칙: [data-model.md](data-model.md)
- API 명세: [contracts/openapi.yaml](contracts/openapi.yaml)
- 확인 방법: [quickstart.md](quickstart.md)

## Technical Context

**Language/Version**: TypeScript, Node.js 24(로컬 개발과 테스트), Cloudflare Workers(운영)

**Primary Dependencies**: Hono 5, `@hono/zod-openapi` 1, Zod 4, `@hono/swagger-ui`, Drizzle ORM. 화면은 기존 React 18, Vite 5, Chakra UI 2 유지

**Storage**: Neon PostgreSQL. 로컬과 테스트는 PGlite(내장 PostgreSQL)

**Testing**: API는 Vitest와 PGlite. 화면은 [quickstart.md](quickstart.md)의 시나리오로 브라우저에서 확인

**Target Platform**: 화면은 Vercel, API는 Cloudflare Workers, 데스크톱 브라우저

**Project Type**: 웹 애플리케이션(화면과 API 분리)

**Performance Goals**: 오래 쉬었던 뒤 첫 목록 5초 이내(SC-006)

**Constraints**: 월 0원(SC-007), 요청당 CPU 10ms, 상시 프로세스 없음, 실제 거래 요청 0건

**Scale/Scope**: 화면 8개, 조회 API 5개, 샘플 토큰 6개와 런치패드 4개

## Constitution Check

| 원칙 | 설계에서 지키는 방법 | 결과 |
|---|---|---|
| I. 실제 자산을 움직이지 않는다 | 거래, 서명, 네트워크 변경 코드를 화면에서 삭제한다. 본인 지갑에는 방문자가 고른 경우에만 주소를 요청한다 | 통과 |
| II. 비밀값은 서버에만 둔다 | DB 접속 정보는 Workers Secret에만 둔다. 화면에는 환경 변수가 필요 없다 | 통과 |
| III. 명세와 테스트를 먼저 쓴다 | API 명세를 먼저 확정하고, 완료 조건마다 실패하는 테스트를 쓴 뒤 구현한다 | 통과 |
| IV. 동작하지 않는 것을 숨기지 않는다 | 모든 화면에 데모 표시를 두고, 막힌 동작은 같은 안내를 쓴다 | 통과 |
| V. 작게 완성한다 | 등록, 로그인, 예약 작업, 페이지 나누기를 넣지 않는다. API 문서는 코드에서 생성한다 | 통과 |

설계를 마친 뒤 다시 확인했으며 위반 사항은 없다.

## 전체 구조

```mermaid
flowchart LR
  B[브라우저] -->|화면| V[Vercel<br/>React]
  B -->|/api 요청| V
  V -->|/api 전달| W[Cloudflare Workers<br/>Hono]
  W -->|읽기 전용 계정| N[(Neon PostgreSQL)]
  M[로컬 명령] -->|테이블 생성, 샘플 입력| N
```

- 브라우저는 `mintyway.6luv.dev` 하나만 사용한다. Vercel이 `/api` 요청을 Workers로 전달하므로 CORS 설정이 필요 없다.
- Workers가 쓰는 DB 계정에는 조회 권한만 준다. API에 실수가 있어도 데이터를 바꿀 수 없다(FR-017).
- 테이블 생성과 샘플 입력은 로컬에서 별도 계정으로 실행한다.

## 백엔드 설계

### 요청 처리 순서

1. **라우트**: 주소와 검색어 형식을 검사한다. 잘못되면 400을 반환한다.
2. **조회 함수**: DB에서 필요한 데이터를 읽는다. 없으면 404를 반환한다.
3. **변환 함수**: 가격을 계산하고 샘플 일정을 오늘 기준으로 옮겨 응답을 만든다(FR-006).

별도의 서비스 클래스나 저장소 인터페이스는 만들지 않는다. 앱은 `createApp(db)`로 만들어, 운영에서는 Neon을, 로컬과 테스트에서는 PGlite를 넣는다.

### 공통 규칙

| 항목 | 규칙 |
|---|---|
| 주소 | `0x`와 16진수 40자. 소문자로 바꿔 조회하고 응답도 소문자 |
| 금액과 수량 | 최소 단위의 정수를 **문자열**로 전달. 일반 숫자로 계산하지 않음 |
| 시각 | UTC 기준 ISO 8601 문자열 |
| 검색어 | 앞뒤 공백 제거, 최대 100자, 대소문자 구분 없음. `%`와 `_`는 일반 글자로 취급 |
| 빈 결과 | 오류가 아니라 `{"items": []}`와 200 |
| 캐시 | 성공한 조회 응답은 60초. 오류는 캐시하지 않음 |

### 오류 응답

모든 오류는 같은 형식을 쓴다.

```json
{ "error": { "code": "TOKEN_NOT_FOUND", "message": "토큰을 찾을 수 없습니다." } }
```

| 상태 | 코드 | 상황 |
|---|---|---|
| 400 | `INVALID_ADDRESS` | 주소 형식이 잘못됨 |
| 400 | `INVALID_QUERY` | 검색어가 100자를 넘음 |
| 404 | `TOKEN_NOT_FOUND`, `LAUNCHPAD_NOT_FOUND` | 형식은 맞지만 데이터가 없음 |
| 404 | `NOT_FOUND` | 없는 API 경로 |
| 405 | `METHOD_NOT_ALLOWED` | 조회가 아닌 요청 |
| 500 | `INTERNAL_ERROR` | DB 연결 실패 등. 자세한 원인은 서버 로그에만 남김 |

## 화면 변경 설계

| 대상 | 변경 | 요구사항 |
|---|---|---|
| 런치패드, 토큰 목록과 검색 | `localStorage`와 더미 데이터 대신 API 사용 | FR-001, 002, 004 |
| 상세 페이지 2개 | 이전 화면의 데이터 대신 URL의 주소로 조회 | FR-003 |
| 단계와 남은 시간 | 기존 계산을 유지하고 API의 일정을 사용 | FR-005 |
| 상단 검색 | 결과를 보여주고 토큰 상세로 이동 | FR-004 |
| 거래 버튼 전체 | 공통 데모 안내 표시 | FR-008, 009 |
| 거래 코드와 Moralis 연동 | 삭제. 개인키와 API 키도 함께 사라짐 | FR-008, 011 |
| 상단바 | 모든 화면에 "샘플 데이터 데모" 표시 | FR-010 |
| 지갑 연결 | 버튼을 누르면 샘플 지갑과 본인 지갑 중 선택. 어느 쪽인지 표시하고, 고른 종류만 브라우저에 기억 | FR-008, 018 |
| 본인 지갑 | 연결할 때만 `eth_requestAccounts`, 새로고침 후에는 창이 뜨지 않는 `eth_accounts`로 주소 확인. 주소는 서버로 보내지 않음 | FR-008, 018 |
| 소유자용 버튼 | 기존 규칙대로 샘플 지갑이 소유한 토큰에서만 표시 | FR-014, 018 |
| 종료된 런치패드 | 토큰 받기와 환불 버튼을 없애고 "종료"로 표시 | FR-009 |
| 포인트 | 샘플 지갑은 고정값 10,000 표시. 본인 지갑은 표시하지 않음 | FR-010, 018 |
| 토큰 상세의 보유자 추이 차트 | 코드에 고정된 2024년 값. 따로 "예시"라고 표시하지 않고, API로 만들지도 않음 | FR-010 |
| 블록 탐색기 링크 | 가상 주소이므로 데모 안내로 변경 | FR-010 |
| 마이페이지 | 연결 전에는 지갑 연결 안내, 샘플 지갑은 API로 보유 토큰과 수량, 본인 지갑은 보유한 샘플 토큰이 없다는 안내 표시 | FR-013, 018 |
| 소셜 링크 편집 | 버튼은 지금처럼 모두에게 표시하고, 저장하면 데모 안내 | FR-009 |
| 샘플 이미지 | 실제 프로젝트 로고를 지우고 가상 토큰 6개의 SVG 추가 | FR-010 |
| 홈 이미지 | `/token_create.webp`로 경로 수정 | FR-012 |
| 불러오기, 오류, 결과 없음 | 공통 안내와 다시 시도 버튼 | FR-013 |

### 유지할 동작

- 화면 8개의 주소, 배치, 색상(FR-014)
- 토큰 생성, 런치패드 생성, 다중 전송의 입력 과정과 입력값 검사, 파일 불러오기
- 단계별 남은 시간 표시, 보유자 원형 차트, 주소 복사

## Project Structure

### Documentation (this feature)

```text
specs/001-public-demo/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/openapi.yaml
├── checklists/requirements.md
└── tasks.md              # 다음 단계에서 작성
```

### Source Code (repository root)

```text
api/                      # 새로 만듦
├── src/
│   ├── worker.ts         # 운영 시작점(Neon)
│   ├── dev.ts            # 로컬 시작점(PGlite)
│   ├── app.ts            # 앱 조립, 오류 처리, API 문서
│   ├── routes/           # tokens.ts, launchpads.ts, wallets.ts
│   ├── schemas.ts        # 요청·응답 정의
│   ├── demo-schedule.ts  # 샘플 일정 계산
│   └── db/               # schema.ts, queries.ts, seed.ts
├── drizzle/              # 테이블 생성 SQL
├── tests/
└── wrangler.jsonc

vite/                     # 기존 화면, 위치 유지
├── src/
│   ├── api/              # API 호출과 응답 타입
│   ├── lib/wallet.ts     # 샘플 지갑 정보, 본인 지갑 주소 조회
│   ├── components/       # 데모 표시, 불러오기 상태 추가
│   └── pages/
└── vercel.json           # /api 전달, 새로고침 처리
```

**Structure Decision**: 기존 `vite/`는 옮기지 않고 `api/`만 추가한다. 두 폴더는 각자 `package.json`을 가지며, 공용 패키지는 만들지 않는다.

`vite/contracts`와 `vite/artifacts`의 스마트 컨트랙트 파일은 이번 범위가 아니므로 그대로 둔다. 다만 화면 코드에서는 더 이상 불러오지 않는다.

## 구현 순서

1. API 기반: 테이블, 샘플 데이터, 오류 처리
2. 안전: 거래 코드 제거, 샘플 지갑, 데모 안내
3. 기능별로 API와 화면을 함께 완성: 런치패드, 토큰, API 문서
4. 전체 확인 후 배포

## 남은 위험

| 위험 | 대응 |
|---|---|
| 로컬(Node, PGlite)과 운영(Workers, Neon)의 차이 | 배포 전에 Wrangler와 Neon 개발용 DB로 같은 시나리오를 확인 |
| Neon이 쉬었다가 깨어나는 시간 | 배포 후 30분 이상 쉬게 한 뒤 첫 요청을 측정(SC-006) |
| 요청당 CPU 10ms | 배포 후 Workers 지표로 확인 |

## Complexity Tracking

원칙 위반이 없어 해당 사항이 없다.
