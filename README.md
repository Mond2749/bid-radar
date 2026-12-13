# Bid Radar

**공공 입찰정보 분석 및 기업 맞춤형 사업 기회 발굴 플랫폼**

![Version](https://img.shields.io/badge/version-v0.3.0-blue) ![Python](https://img.shields.io/badge/Python-3.13-3776AB) ![Next.js](https://img.shields.io/badge/Next.js-16-black) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1) ![Backend coverage](https://img.shields.io/badge/backend%20coverage-95.45%25-success) ![CI](https://github.com/Mond2749/bid-radar/actions/workflows/ci.yml/badge.svg?branch=main)

## 1. 프로젝트 소개

Bid Radar는 나라장터 공개 입찰정보를 자동 수집하고, 기업이 필요한 사업 기회를 검색·분석할 수 있도록 지원하는 개인 개발 프로젝트다. 초기에는 IT·정보보안 분야를 중심으로 개발하며, 향후 다양한 산업의 영업 및 사업관리 플랫폼으로 확장하는 것을 목표로 한다.

현재 v0.3.0은 로컬 개발·검증 단계이며, 인증 및 운영 환경 배포는 아직 지원하지 않는다.

## 2. 주요 기능

| 기능 | 구현 내용 |
|---|---|
| 자동 수집 | 나라장터 용역 공고 API, 페이지네이션, 재시도, 증분 수집 |
| 데이터 관리 | 정규화, UPSERT, 공고 차수 관리, 원본 JSON 및 수집 이력 |
| 대시보드 | 유효 공고, 접수 중, 마감 임박, 예산, 기관·분류 순위, 최근 30일 추이 |
| 입찰 검색 | 복수 키워드 AND/OR, 기관, 분류, 예산, 상태, 마감일, 정렬 및 페이지네이션 |
| 공고 상세 | 공고 정보, 일정, 첨부파일, 변경 이력, 최신 공고 연결 |
| 맞춤 추천 | 기업 사업 분야·기술·예산·준비 기간 기반 점수와 추천 근거 |
| 품질 관리 | 단위·DB 통합·브라우저 E2E 테스트 및 CI 품질 기준 |

## 3. 개발 성과

2026-12-13 GitHub Actions 실행 결과(커밋 `7dd783c`) 기준이다.

| 검증 항목 | 결과 | 최소 기준 |
|---|---:|---:|
| 백엔드 테스트 | 334/334 통과 | 전체 통과 |
| 백엔드 구문 커버리지 | 95.45% (945/990) | 90% |
| 프론트엔드 구문 커버리지 | 97.65% | 90% |
| 프론트엔드 분기 커버리지 | 95.45% | 85% |
| 프론트엔드 함수 커버리지 | 100% | 90% |
| 프론트엔드 라인 커버리지 | 97.84% | 90% |
| E2E CI | 성공 | 전체 통과 |
| 전체 CI 실행 시간 | 4분 10초 | — |

커버리지는 설정된 측정 범위에 한하며, 프론트엔드 공통 UI 생성 코드와 루트 레이아웃 등 제외 대상이 있다. 커버리지가 서비스 전체의 무결성이나 보안성을 보장하지는 않는다.

[GitHub Actions 실행 이력](https://github.com/Mond2749/bid-radar/actions)

## 4. 시스템 아키텍처

```mermaid
flowchart LR
    A[나라장터 용역 API] --> B[API Client]
    S[APScheduler] --> C[Collector]
    B --> C
    C --> D[Normalizer]
    D --> E[Repository]
    E --> F[(PostgreSQL 17)]
    F --> G[FastAPI]
    G --> H[Next.js 웹 서비스]
    M[Alembic] --> F
```

수집, 정규화, 저장, 서비스 로직, 화면 표현을 분리한다. 데이터베이스 스키마 변경은 Alembic으로 관리하며, 프론트엔드는 REST API를 통해 데이터를 조회한다.

## 5. 기술 스택

| 영역 | 기술 |
|---|---|
| 데이터 수집 | Python 3.13, Requests, APScheduler |
| 백엔드 | FastAPI, Pydantic, Uvicorn |
| 데이터베이스 | PostgreSQL 17, SQLAlchemy, Psycopg, Alembic |
| 프론트엔드 | Node.js 26, Next.js 16, React, TypeScript, Tailwind CSS |
| UI 및 시각화 | shadcn/ui, Lucide, Recharts |
| 테스트 | Pytest, pytest-cov, Vitest, React Testing Library, Playwright |
| 인프라 및 형상관리 | Docker Compose, Git, GitHub Actions |

## 6. 데이터베이스 설계

```mermaid
erDiagram
    ORGANIZATIONS o|--o{ BIDS : 발주기관
    ORGANIZATIONS o|--o{ BIDS : 수요기관
    BID_CATEGORIES o|--o{ BIDS : 분류
    BIDS ||--o{ BID_ATTACHMENTS : 첨부
    BIDS ||--o{ RAW_BIDS : 원본
    COLLECTION_LOGS ||--o{ RAW_BIDS : 수집
    COLLECTION_CHECKPOINTS {
        string source PK
        datetime last_collected_at
        datetime initial_start_at
        datetime updated_at
    }
```

| 테이블 | 역할 |
|---|---|
| organizations | 발주기관 및 수요기관 |
| bid_categories | 사업 분류 |
| bids | 정규화된 공고 및 차수 |
| bid_attachments | 첨부파일 메타데이터 |
| raw_bids | 일부 개인정보 필드를 제외한 원본 스냅샷 |
| collection_logs | 수집 작업 결과 |
| collection_checkpoints | 증분 수집 진행 위치 |

`UNIQUE (source, notice_no, notice_order)` 제약으로 동일 차수의 중복 저장을 방지한다. 검색·통계·추천은 공고번호별 최신 차수 중 등록·재공고·변경공고를 대상으로 하며, 최신 차수가 취소공고인 경우 제외한다. 상세 화면에서는 이전 차수도 조회할 수 있다.

## 7. 데이터 수집 및 장애 대응

```mermaid
flowchart TD
    A[체크포인트 확인] --> B[조회 범위 계산]
    B --> C[API 페이지 수집 및 검증]
    C --> D[정규화 및 UPSERT]
    D --> E{모든 레코드 처리 성공?}
    E -->|예| F[수집 이력 및 체크포인트 저장]
    E -->|아니오| G[실패 또는 부분 성공 기록]
    G --> H[체크포인트 유지]
```

- HTTP 재시도 및 응답 구조·페이지 건수·중복 식별자 검증
- 필수 필드, 숫자, 날짜 정규화 및 KST 처리
- 레코드별 Savepoint로 일부 데이터 오류 격리
- 최초 수집 시작 위치 저장 및 성공한 조회 범위 기준 체크포인트 전진
- 중첩 조회 구간을 통한 누락 위험 완화
- PostgreSQL Advisory Lock으로 스케줄러 간 동시 수집 방지

| 환경변수 | 기본 설정 |
|---|---:|
| COLLECTION_INTERVAL_MINUTES | 60 |
| COLLECTION_OVERLAP_MINUTES | 10 |
| INITIAL_LOOKBACK_HOURS | 24 |
| COLLECTION_MAX_WINDOW_HOURS | 24 |
| COLLECTION_MAX_WINDOWS_PER_RUN | 10 |

수집 대상은 현재 용역 공고 API이며, 과거 조회 범위 밖에서 발생한 변경 공고의 완전한 추적은 보장하지 않는다. 원본 스냅샷은 반복 수집 시 추가될 수 있다.

## 8. 맞춤 추천 알고리즘

현재는 공고 제목의 키워드 일치와 기업 입력 조건을 이용한 규칙 기반 추천이다.

| 평가 항목 | 점수 산정 | 최대 |
|---|---|---:|
| 사업 분야 | 일치 키워드당 20점 | 40 |
| 기술 역량 | 일치 키워드당 15점 | 30 |
| 예산 적합성 | 설정한 예산 범위 충족 시 20점 | 20 |
| 준비 기간 | 남은 기간이 설정값 이상이면 10점 | 10 |
| 합계 | 각 항목 합산 | 100 |

80점 이상 적극 추천, 60점 이상 추천, 40점 이상 검토 필요, 그 미만은 낮은 적합도로 표시한다. 유효 공고 중 마감일이 지나지 않고 키워드가 일치하는 공고를 평가하며, 점수 및 추천 근거를 함께 제공한다.

추천 점수는 입찰 참가 자격, 낙찰 확률 또는 실제 사업 수익성을 의미하지 않는다. 기업 프로필 영구 저장과 첨부문서 본문 분석은 현재 범위에 포함되지 않는다.

## 9. REST API

기본 주소: `http://127.0.0.1:8000`

| Method | Endpoint | 설명 |
|---|---|---|
| GET | /health | API 상태 |
| GET | /health/db | DB 연결 상태 |
| GET | /api/v1/bids | 공고 검색 및 목록 |
| GET | /api/v1/bids/{id} | 공고 상세 및 이력 |
| GET | /api/v1/organizations | 기관 목록 |
| GET | /api/v1/categories | 사업 분류 |
| GET | /api/v1/statistics | 대시보드 통계 |
| POST | /api/v1/recommendations | 기업 맞춤 추천 |

API 명세는 서버 실행 후 [Swagger UI](http://127.0.0.1:8000/docs)에서 확인할 수 있다.

## 10. 보안 설계

- API 인증키 및 DB 비밀번호 환경변수 관리, 실제 `.env` Git 제외
- 로컬 PostgreSQL 포트 및 개발 API의 루프백 바인딩
- Pydantic 입력값 검증, SQLAlchemy 기반 쿼리 및 검색 와일드카드 이스케이프
- 로컬 프론트엔드 출처로 CORS 제한
- HTTPS 및 나라장터 도메인 기반 외부 링크 허용 목록, `noopener noreferrer` 적용
- 목록 복귀 URL의 내부 경로 검증
- 원본 JSON에서 지정된 개인정보 필드 제외(완전한 비식별화는 아님)
- 테스트 DB 이름 검증 및 E2E 데이터 생성 명시적 실행 플래그
- CI 저장소 권한 `contents: read` 제한

인증·인가, 감사 로그, 데이터 보존 정책, 의존성 취약점 검사 및 운영 보안 강화는 후속 개발 대상이다. 현재 서비스는 인터넷에 직접 공개하지 않는 로컬 개발용이다.

## 11. 설치 및 실행 (Windows PowerShell)

필요 환경: Git, Python 3.13, Node.js 26, Docker Desktop, 나라장터 용역 입찰공고 API 인증키.

```powershell
git clone https://github.com/Mond2749/bid-radar.git
cd bid-radar
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

`.env`에 실제 API 인증키와 DB 비밀번호를 설정한다. 아래 값은 설정 예시이며 실제 비밀번호를 저장소에 올리지 않는다.

```dotenv
G2B_SERVICE_KEY=
POSTGRES_DB=bid_radar
POSTGRES_USER=bid_radar
POSTGRES_PASSWORD=
POSTGRES_PORT=5433
COLLECTION_INTERVAL_MINUTES=60
COLLECTION_OVERLAP_MINUTES=10
INITIAL_LOOKBACK_HOURS=24
COLLECTION_MAX_WINDOW_HOURS=24
COLLECTION_MAX_WINDOWS_PER_RUN=10
```

```powershell
docker compose up -d
python -m alembic upgrade head
python -m database.test_connection
```

### 데이터 수집

```powershell
# 수동 수집
python -m collectors.g2b.pipeline
# 또는 주기적 수집 (별도 터미널)
python -m scheduler.main
```

### 백엔드 실행

프로젝트 루트의 가상환경에서 실행한다.

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### 프론트엔드 실행

별도 터미널에서 실행한다.

```powershell
cd frontend
Copy-Item .env.example .env.local
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1
```

`.env.local`의 `NEXT_PUBLIC_API_URL`은 `http://127.0.0.1:8000/api/v1`로 설정한다. [서비스 접속](http://127.0.0.1:3000)

| 화면 | 경로 |
|---|---|
| 대시보드 | / |
| 입찰공고 검색 | /bids |
| 공고 상세 | /bids/{id} |
| 기업 맞춤 추천 | /recommendations |

종료 시 각 서버에서 Ctrl+C를 누르고, 프로젝트 루트에서 `docker compose down`을 실행한다.

## 12. 테스트 및 CI

```mermaid
flowchart TD
    A[Push 또는 Pull Request] --> B[Backend CI]
    A --> C[Frontend CI]
    B --> D[E2E CI]
    C --> D
    D --> E[검증 완료]
```

백엔드는 실제 PostgreSQL 통합 테스트와 단위 테스트, Alembic 스키마 검증 및 Python 문법 검사를 수행한다. 프론트엔드는 타입 검사, ESLint, Vitest, 커버리지 기준, Production Build를 검증한다. E2E는 별도 DB에 합성 데이터를 생성하고 FastAPI와 Chromium 브라우저를 연결한다.

### 로컬 백엔드 단위 테스트

```powershell
python -m pytest tests --ignore=tests/integration -v
```

### 로컬 DB 통합 테스트

기본 Docker 설정으로 DB를 초기화한 경우, 최초 한 번 테스트 DB를 생성한다.

```powershell
docker exec bid-radar-postgres psql -U bid_radar -d postgres -c "CREATE DATABASE bid_radar_test OWNER bid_radar;"
$previousDb = $env:POSTGRES_DB
$previousFlag = $env:RUN_INTEGRATION_TESTS
try {
    $env:POSTGRES_DB = "bid_radar_test"
    $env:RUN_INTEGRATION_TESTS = "1"
    python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw "Migration failed" }
    python -m pytest tests -v --cov=backend --cov=collectors --cov=database --cov=scheduler --cov-report=term-missing --cov-fail-under=90
} finally {
    $env:POSTGRES_DB = $previousDb
    $env:RUN_INTEGRATION_TESTS = $previousFlag
}
```

통합 테스트는 전용 DB의 데이터를 초기화한다. 실제 서비스 DB를 사용하지 않는다.

### 프론트엔드 테스트

```powershell
cd frontend
npm.cmd ci
npx.cmd next typegen
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run test:coverage
npm.cmd run build
```

### E2E 테스트

기본 Docker 설정 기준 최초 한 번 E2E DB를 생성한다. 기존 8000·3000번 포트의 개발 서버를 종료한 후 진행한다.

```powershell
docker exec bid-radar-postgres psql -U bid_radar -d postgres -c "CREATE DATABASE bid_radar_e2e OWNER bid_radar;"
$previousDb = $env:POSTGRES_DB
$previousFlag = $env:RUN_E2E_SEED
try {
    $env:POSTGRES_DB = "bid_radar_e2e"
    $env:RUN_E2E_SEED = "1"
    python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw "Migration failed" }
    python -m scripts.seed_e2e
    if ($LASTEXITCODE -ne 0) { throw "Seed failed" }
    python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
} finally {
    $env:POSTGRES_DB = $previousDb
    $env:RUN_E2E_SEED = $previousFlag
}
```

별도 터미널에서:

```powershell
cd frontend
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Seed 재실행은 E2E DB의 기존 데이터를 초기화한다. CI는 `backend-test-reports`, `frontend-test-reports`, `e2e-test-reports` 업로드를 시도하며 보존 기간은 14일이다.

## 13. 초기 데이터 분석 사례

2026-12-11 하루의 나라장터 용역 공고 표본에 대한 v0.2.0 분석 결과다.

| 지표 | 결과 |
|---|---:|
| 수집 공고 | 1,047 |
| 원본 필드 | 114 |
| 중복 / 식별자 누락 | 0 / 0 |
| ICT 서비스 공고 | 198 (18.91%) |
| ICT 운영 및 유지관리 | 171 (ICT 중 86.36%) |
| 마감일 누락 | 58 (5.54%) |

단일 날짜의 표본으로 전체 공공조달 시장의 분포를 의미하지 않는다. 마감일 누락 데이터는 NULL로 관리한다.

## 14. 프로젝트 구조

```text
bid-radar/
├── .github/workflows/ci.yml
├── backend/
│   ├── api/                 # REST API 라우터
│   ├── core/                # 공통 의존성
│   ├── schemas/             # 요청 및 응답 모델
│   ├── services/            # 검색, 상태, 통계, 추천 로직
│   └── main.py
├── collectors/g2b/          # API 수집 및 정규화
├── database/                # ORM, 저장소, 체크포인트, Lock
│   └── migrations/          # Alembic 마이그레이션
├── scheduler/               # 자동 수집 스케줄러
├── frontend/
│   ├── src/app/             # 서비스 화면
│   ├── src/components/      # UI 컴포넌트
│   ├── src/lib/             # API 및 공통 유틸리티
│   ├── src/types/           # TypeScript 타입
│   └── e2e/                 # Playwright 테스트
├── tests/                   # 백엔드 테스트
│   └── integration/         # PostgreSQL 통합 테스트
├── scripts/seed_e2e.py       # E2E 합성 데이터 생성
├── docs/                    # 기술 문서 디렉터리
├── bid-radar-v0.1-init/      # 초기 기획 및 프로토타입
├── docker-compose.yml
├── requirements.txt
└── README.md
```

## 15. 개발 로드맵

| 버전 | 목표 | 상태 |
|---|---|---|
| v0.1.0 | 기획 및 프로토타입 | 완료 |
| v0.2.0 | API 수집 및 데이터베이스 | 완료 |
| v0.3.0 | 검색, 통계, 맞춤 추천 및 품질 자동화 | 구현·CI 검증 완료 |
| v0.4.0 | 관심 공고 및 영업 기회 관리 | 예정 |
| v0.5.0 | 사업계획 및 문서 관리 | 예정 |
| v0.6.0 | 인증 및 권한 관리 | 예정 |
| v0.9.0 | 베타 서비스 | 예정 |
| v1.0.0 | 운영 서비스 출시 | 예정 |

## 16. 관련 문서

초기 기획 자료이며 현재 구현과 일부 차이가 있을 수 있다.

- [사업계획서](bid-radar-v0.1-init/docs/01-business/BUSINESS_PLAN.md)
- [소프트웨어 요구사항](bid-radar-v0.1-init/docs/02-requirements/SRS.md)
- [초기 로드맵](bid-radar-v0.1-init/ROADMAP.md)
- [기여 가이드](bid-radar-v0.1-init/CONTRIBUTING.md)
- [보안 정책](bid-radar-v0.1-init/SECURITY.md)
- [초기 프로토타입](bid-radar-v0.1-init/prototypes/v0.1/index.html)

## 17. 개발자 및 라이선스

**[Mond2749](https://github.com/Mond2749)** — 정보보안 운영, SIEM, 데이터 엔지니어링, Python 자동화.

별도의 오픈소스 라이선스는 지정하지 않았다. 저장소 공개가 일반적인 사용·수정·배포 허가를 의미하지 않는다. 원천 데이터의 이용 조건은 제공 기관의 정책을 따른다.
