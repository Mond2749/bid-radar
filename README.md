
# Bid Radar

### Public Procurement Intelligence & Business Management Platform

IT·정보보안 기업을 위한 입찰정보 분석 및 사업관리 플랫폼

![Version](https://img.shields.io/badge/version-v0.2.0-blue)
![Python](https://img.shields.io/badge/Python-3.12-3776AB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1)
![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED)
![Tests](https://img.shields.io/badge/Tests-23%20Passed-success)
![CI](https://github.com/Mond2749/bid-radar/actions/workflows/ci.yml/badge.svg?branch=feature/g2b-collector)

---

## 1. Project Overview

Bid Radar는 나라장터 공개 데이터를 활용하여
기업의 신규 사업 기회 발굴과 입찰정보 분석,
영업 및 사업계획 관리를 지원하는 플랫폼이다.

초기에는 IT·정보보안 산업에 집중하며,
향후 다양한 산업으로 확장하는 것을 목표로 한다.

### Project Objectives

- 공공 입찰정보 자동 수집 및 분석
- 기업별 맞춤형 사업 기회 추천
- 입찰 일정 및 영업 기회 관리
- 사업계획 및 관련 문서 관리
- 데이터 기반 사업 의사결정 지원

본 프로젝트는 소프트웨어 개발 역량 강화와
실제 사업 가능성 검증을 목적으로 진행한다.

---

## 2. Development Status

**Current Milestone: v0.2.0**

| Feature | Status |
|---|---|
| HTML Prototype | Completed |
| G2B Open API Integration | Completed |
| Pagination & Retry | Completed |
| Data Quality Analysis | Completed |
| PostgreSQL Storage | Completed |
| Data Normalization | Completed |
| UPSERT & Duplicate Prevention | Completed |
| Database Migration | Completed |
| Automated Scheduler | Completed |
| Unit Testing | Completed |
| GitHub Actions CI | Completed |
| Search & Recommendation | Planned |
| Business Management | Planned |
| Authentication & Authorization | Planned |
| Production Deployment | Planned |

---

## 3. Key Achievements

| Metric | Result |
|---|---:|
| Collected Bid Notices | 1,047 |
| Source Data Fields | 114 |
| Unique Bid Notices | 1,047 |
| Duplicate Records | 0 |
| Missing Identifiers | 0 |
| ICT Service Notices | 198 |
| Unit Tests Passed | 23 |
| Normalizer Coverage | 100% |
| Repository Coverage | 25% |
| Measured Coverage | 62% |

Data collection results are based on a
single-day G2B service notice sample
collected for December 11, 2026.

Coverage applies only to the normalizer
and repository modules.

---

## 4. System Architecture

```mermaid
flowchart TD
    A[G2B Open API] --> B[API Client]
    B --> C[Data Collector]
    C --> D[Data Normalizer]
    D --> E[Repository]
    E --> F[(PostgreSQL)]

    G[APScheduler] --> C
    H[Alembic] --> F

    I[GitHub Actions] --> J[Pytest]
    J --> D
    J --> E

    F -. Future .-> K[FastAPI]
    K -. Future .-> L[Next.js Web Platform]
```

### Architecture Principles

- Modular architecture
- Separation of responsibilities
- Database schema version control
- Idempotent bid record storage
- Environment-based configuration
- Automated testing
- Security-oriented development

---

## 5. Technology Stack

### Implemented

| Category | Technology |
|---|---|
| Language | Python |
| Data Source | G2B Open API |
| HTTP Client | Requests |
| Database | PostgreSQL 17 |
| ORM | SQLAlchemy |
| Database Driver | Psycopg |
| Migration | Alembic |
| Scheduler | APScheduler |
| Infrastructure | Docker Compose |
| Testing | Pytest, Pytest-cov |
| CI | GitHub Actions |
| Version Control | Git, GitHub |

### Planned

| Category | Technology |
|---|---|
| Backend | FastAPI |
| Frontend | Next.js |
| Language | TypeScript |
| Authentication | To be determined |
| Cloud Infrastructure | To be determined |

---

## 6. Database Design

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ BIDS : issues
    ORGANIZATIONS ||--o{ BIDS : demands
    BID_CATEGORIES ||--o{ BIDS : classifies
    BIDS ||--o{ BID_ATTACHMENTS : contains
    BIDS ||--o{ RAW_BIDS : tracks
    COLLECTION_LOGS ||--o{ RAW_BIDS : collects
```

| Table | Description |
|---|---|
| organizations | 발주기관 및 수요기관 |
| bid_categories | 공공조달 산업 및 사업 분류 |
| bids | 정규화된 입찰공고 |
| bid_attachments | 공고 첨부파일 정보 |
| raw_bids | 개인정보 일부 제거 후 수집한 JSON |
| collection_logs | 데이터 수집 이력 |

### Unique Constraint

```sql
UNIQUE (source, notice_no, notice_order)
```

동일 공고의 반복 수집 시 중복 저장을 방지하며,
공고 차수별 데이터를 구분하여 관리한다.

---

## 7. Data Collection Pipeline

```mermaid
flowchart LR
    A[Collect] --> B[Validate]
    B --> C[Normalize]
    C --> D[UPSERT]
    D --> E[Store]
    E --> F[Collection Log]
```

### Collection Features

- 나라장터 용역 입찰공고 API 연동
- 페이지네이션 기반 데이터 수집
- HTTP 오류 재시도
- 필수 식별자 검증
- 데이터 타입 정규화
- KST 시간대 처리
- NULL 및 빈 값 처리
- 첨부파일 메타데이터 분리
- PostgreSQL UPSERT
- 수집 성공 및 실패 이력 관리

### Scheduler Configuration

| Setting | Default |
|---|---|
| Collection Interval | 60 minutes |
| Initial Lookback | 24 hours |
| Collection Overlap | 10 minutes |
| Timezone | Asia/Seoul |
| Concurrent Jobs | 1 per scheduler process |

현재 증분 수집은 마지막 성공 작업의
시작 시점을 기준으로 동작한다.

정확한 조회 범위 체크포인트와
과거 공고 변경 감지는 향후 개선 예정이다.

---

## 8. Data Analysis

### Industry Distribution

| Industry | Notices |
|---|---:|
| ICT 서비스 | 198 |
| 시설물관리 및 청소서비스 | 172 |
| 기술용역 | 155 |
| 폐기물 처리 및 재활용서비스 | 136 |
| 행사관리 및 기타 사업 지원서비스 | 114 |
| 여행·숙박·음식·운송 및 보험서비스 | 103 |
| 교육 및 전문직종/기술서비스 | 56 |
| 임대·위탁 및 수리서비스 | 53 |
| 연구조사서비스 | 41 |
| 매체제작·디자인·홍보/마케팅 | 17 |
| 정보통신방송서비스 | 2 |
| **Total** | **1,047** |

### ICT Service Distribution

| Category | Notices |
|---|---:|
| 운영 및 유지관리 | 171 |
| SW 및 시스템 개발 | 13 |
| 시스템 운영환경 구축 | 6 |
| 디지털콘텐츠 개발 | 4 |
| DB구축 및 자료입력 | 2 |
| ICT사업 컨설팅 | 2 |
| **Total** | **198** |

### Data Quality

- Duplicate records: 0
- Missing identifiers: 0
- Missing bid deadlines: 58 (5.54%)

입찰마감일이 누락된 공고도 삭제하지 않고
NULL 값으로 관리한다.

분석 결과는 특정 날짜의 수집 표본이며
전체 공공조달 시장의 분포를 의미하지 않는다.

---

## 9. Repository Structure

```text
bid-radar/
├── .github/
│   └── workflows/
│       └── ci.yml
├── collectors/
│   └── g2b/
│       ├── config.py
│       ├── client.py
│       ├── collector.py
│       ├── inspect_data.py
│       ├── analyze_data.py
│       ├── normalizer.py
│       └── pipeline.py
├── database/
│   ├── connection.py
│   ├── models.py
│   ├── repository.py
│   ├── test_connection.py
│   └── migrations/
├── scheduler/
│   └── main.py
├── tests/
│   ├── test_normalizer.py
│   └── test_repository.py
├── bid-radar-v0.1-init/
├── alembic.ini
├── docker-compose.yml
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## 10. Getting Started

### Prerequisites

- Python 3.12 recommended
- Docker Desktop
- Git
- G2B Open API Service Key

### Clone Repository

```bash
git clone https://github.com/Mond2749/bid-radar.git
cd bid-radar
```

### Create Virtual Environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

### Environment Configuration

```powershell
Copy-Item .env.example .env
```

Configure the `.env` file.

```dotenv
G2B_SERVICE_KEY=

POSTGRES_DB=bid_radar
POSTGRES_USER=bid_radar
POSTGRES_PASSWORD=
POSTGRES_PORT=5433

COLLECTION_INTERVAL_MINUTES=60
COLLECTION_OVERLAP_MINUTES=10
INITIAL_LOOKBACK_HOURS=24
```

Use your own API key and database password.

### Start PostgreSQL

```bash
docker compose up -d
```

### Database Migration

```bash
alembic upgrade head
```

### Database Connection Test

```bash
python -m database.test_connection
```

### Run Data Collection

```bash
python -m collectors.g2b.pipeline
```

### Run Automated Scheduler

```bash
python -m scheduler.main
```

### Stop Infrastructure

```bash
docker compose down
```

---

## 11. Testing & Continuous Integration

### Run Unit Tests

```bash
python -m pytest tests/test_normalizer.py tests/test_repository.py -v
```

### Run Coverage

```bash
python -m pytest tests/test_normalizer.py tests/test_repository.py --cov=collectors.g2b.normalizer --cov=database.repository --cov-report=term-missing
```

### Test Results

| Module | Coverage |
|---|---:|
| normalizer.py | 100% |
| repository.py | 25% |
| Total Measured Coverage | 62% |

```text
23 passed
```

GitHub Actions automatically executes
unit tests and Python syntax checks
on configured push and pull request events.

### Planned Test Improvements

- PostgreSQL integration testing
- API response mocking
- API failure and retry testing
- Scheduler recovery testing
- End-to-end testing

---

## 12. Security

Security is considered throughout the development process.

### Implemented Controls

- API credentials managed through environment variables
- Sensitive configuration excluded from Git
- PostgreSQL port bound to localhost
- Selected personal information fields excluded from raw JSON
- Synthetic test data
- Read-only GitHub Actions repository permissions
- Database schema version control

### Planned Controls

- Authentication and authorization
- Role-Based Access Control (RBAC)
- Audit logging
- Data retention policies
- Secret rotation
- Dependency vulnerability scanning
- Production security hardening

The current implementation is intended
for local development and testing.

It is not yet production-ready.

---

## 13. Development Roadmap

| Version | Milestone | Status |
|---|---|---|
| v0.1.0 | Project Planning & Prototype | Completed |
| v0.2.0 | API Collection & Database | Completed |
| v0.3.0 | Search & Recommendation | Planned |
| v0.4.0 | Sales & Opportunity Management | Planned |
| v0.5.0 | Business Planning & Documents | Planned |
| v0.6.0 | Authentication & Authorization | Planned |
| v0.9.0 | Beta Service | Planned |
| v1.0.0 | Production Release | Planned |

---

## 14. Documentation

- [Business Plan](bid-radar-v0.1-init/docs/01-business/BUSINESS_PLAN.md)
- [Software Requirements](bid-radar-v0.1-init/docs/02-requirements/SRS.md)
- [Roadmap](bid-radar-v0.1-init/ROADMAP.md)
- [Contributing Guide](bid-radar-v0.1-init/CONTRIBUTING.md)
- [Security Policy](bid-radar-v0.1-init/SECURITY.md)
- [Initial Prototype](bid-radar-v0.1-init/prototypes/v0.1/index.html)

---

## 15. Author

**Mond2749**

Information Security · Data Engineering · Security Automation

- SIEM
- Data Pipeline
- Python Automation
- Database Engineering
- Security Operations

GitHub: https://github.com/Mond2749

---

## 16. License

No open-source license has been designated.

Public access to this repository does not
grant general permission for commercial use.

---

**Bid Radar — Discover Opportunities. Build Intelligence.**