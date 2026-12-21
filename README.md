<div align="center">

# 📚 AI 기반 개인 맞춤형 독서 기록 웹앱 "Bookly"

> **책을 발견하고, 읽고, 기억하는 과정을 하나로 연결하는 개인 독서 공간**

Bookly는 도서 탐색, 개인 서재 관리, 독서 기록·분석, AI 맞춤 추천을 하나의 흐름으로 제공하는 반응형 웹 애플리케이션입니다.  
단순히 읽은 책 목록을 보관하는 데 그치지 않고, **도서 발견 → 서재 등록 → 독서 상태 관리 → 감상 기록 → 독서 활동 회고**까지 이어지는 경험을 지원합니다.

</div>

---

## 💡 기획 배경과 목표

책을 읽고 싶어도 지금의 기분이나 상황에 어울리는 책을 선택하기 어렵고, 읽은 후의 감상은 꾸준히 기록하지 않으면 쉽게 잊힙니다. 특히 독서 목적, 선호하는 분위기, 피하고 싶은 소재와 같은 복합적인 요구는 일반적인 제목·저자 검색만으로 표현하기 어렵습니다.

Bookly는 이러한 문제를 해결하기 위해 **AI를 이용한 개인화된 도서 발견**과 **독서 경험의 지속적인 기록**을 결합했습니다. 추천 결과를 수동적으로 소비하기보다 질문에 답하고 조건을 수정하면서 스스로 책을 고를 수 있도록 설계했으며, 읽은 책의 기록과 통계를 통해 독서 경험이 축적되도록 했습니다.

궁극적으로 Bookly는 **이용자가 자신의 독서 취향을 이해하고, 책을 고르고 읽고 돌아보는 과정을 주도적으로 관리하는 서비스**를 지향합니다.

---

## 🎯 주요 기능

- <strong>🏠 홈</strong> : 오늘의 도서 탐색, 현재 읽는 책과 최근 읽은 책 확인

- <strong>🔎 도서 검색</strong> : 카카오 도서 검색 API 기반 도서 검색·정렬·상세 정보

- <strong>📚 나의 서재</strong> : **위시리스트 / 독서 중 / 완독**으로 독서 상태 관리, 제목·저자 검색

- <strong>📝 독서 기록</strong> : 별점, 한줄평, 인상 깊은 문장, 메모, 독서 시작·종료일 기록

- <strong>🗂️ 독서 아카이브</strong> : 책 제목·저자·출판사·기록 내용·기간 조건 검색

- <strong>📊 독서 분석</strong> : 완독 권수, 별점 분포 등 개인 독서 활동 시각화

- <strong>🤖 AI 맞춤 추천</strong> : 10개 설문 문항과 자유 입력을 통한 개인화 추천, 추천 이유, 추가 추천 및 세션별 기록 관리

- <strong>🔐 계정</strong> : 이메일·비밀번호 기반 가입·로그인, 비밀번호 변경

### AI 추천 처리 흐름

1. 사용자가 현재 상황, 독서 목적, 취향 및 회피 조건에 응답합니다.
2. 서버가 설문 문맥을 바탕으로 도서 후보 검색 조건을 도출합니다.
3. 카카오 도서 검색 API에서 실제 출간된 도서 후보를 수집합니다.
4. Gemini가 후보와 사용자 응답의 적합성을 검토하고 추천 이유를 작성합니다.
5. 추가 추천 시에는 기존 추천 결과와 **ISBN 및 정규화한 제목·저자**를 비교해 중복을 방지하도록 구성했습니다.

추천 내역은 브라우저 저장소에 보관됩니다. 저장된 기록의 범위와 보존 여부는 브라우저 환경에 따라 달라질 수 있습니다.

---

## 🛠 Tech Stack

### Frontend

<p>
  <img src="https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
</p>

### Backend / Database

<p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white"/>
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white"/>
  <img src="https://img.shields.io/badge/Amazon_RDS-527FFF?style=for-the-badge&logo=amazonrds&logoColor=white"/>
</p>

### Infrastructure

<p>
  <img src="https://img.shields.io/badge/Amazon_EC2-FF9900?style=for-the-badge&logo=amazonec2&logoColor=white"/>
  <img src="https://img.shields.io/badge/AWS_VPC-8C4FFF?style=for-the-badge&logo=amazonwebservices&logoColor=white"/>
  <img src="https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white"/>
</p>

### AI / API

<p>
  <img src="https://img.shields.io/badge/Google_Gemini_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white"/>
  <img src="https://img.shields.io/badge/Kakao_Book_API-FFCD00?style=for-the-badge&logo=kakao&logoColor=black"/>
</p>

| 구분 | 기술 | 역할 |
| --- | --- | --- |
| Frontend | React 19, TypeScript | 반응형 화면 및 사용자 인터페이스 |
| Backend | Node.js, Express | 인증, 도서·독서 기록 API, 외부 API 연동 |
| Database | PostgreSQL / Amazon RDS | 회원 정보 및 서재·독서 기록 저장 |
| Infrastructure | Amazon EC2, Own VPC, Nginx | 웹 애플리케이션 호스팅 및 요청 전달 |
| AI | Google Gemini API | 설문 해석 및 도서 추천 |
| 도서 데이터 | 카카오 도서 검색 API | 도서 검색과 서지 정보 |

---

## 🧱 시스템 구조도

배포 환경에서는 브라우저가 Nginx를 통해 React 정적 파일에 접근하며, `/api/` 요청은 로컬 Express 서버(`127.0.0.1:3001`)로 전달됩니다. PostgreSQL DB 연결과 외부 API 호출은 서버에서 처리합니다.

```text
브라우저
  └─ Nginx (EC2, React 정적 파일)
       └─ /api → Express (EC2)
                   ├─ PostgreSQL (Amazon RDS)
                   ├─ 카카오 도서 검색 API
                   └─ Gemini API
```

클라우드 컴퓨팅 프로젝트에서는 직접 생성한 VPC(`70.70.0.0/16`)를 사용했습니다. 실제 인프라의 서브넷·보안 그룹 구성은 배포 환경 설정에 따라 확인해야 합니다.

---

## 📂 프로젝트 구조

```text
bookly-web/
├─ src/                  # React 화면, 컴포넌트, API 클라이언트
│  ├─ pages/             # 홈, 검색, 서재, 기록, 독서 분석, AI 추천 등
│  ├─ preview/           # 개발 전용 가상 사용자·도서 데이터
│  └─ ...
├─ server/               # Express API, 추천 로직, DB 스키마 및 테스트
│  └─ schema.sql         # 새 PostgreSQL 데이터베이스 초기화용
├─ deploy/               # Nginx / systemd 설정 예시
├─ .env.example          # 필요한 환경 변수 목록 (비밀값 없음)
├─ package.json          # 의존성 및 npm 실행 명령
├─ index.html
└─ README.md
```

`src/preview/mockData.ts`의 책과 사용자 정보는 **로컬 UI 확인을 위한 예시 데이터**이며, 실제 RDS 데이터가 아닙니다. 해당 파일은 개발 미리보기 기능에서 사용되므로 임의로 삭제하지 않는 것을 권장합니다.

---

## 🚀 로컬 설치와 테스트

### 1. 준비 사항

- Node.js 및 npm
- 실제 API 연동 테스트 시 PostgreSQL 연결 정보와 카카오·Gemini API 키
- 설치된 의존성(`node_modules`)은 제출 ZIP에 포함하지 않습니다. 압축 해제 후 프로젝트 루트에서 아래 명령으로 설치합니다. 현재 ZIP에는 `package-lock.json`이 없어 `npm install` 시 의존성 버전이 새로 해석될 수 있으며, 설치 후 생성된 lock 파일을 보관하면 이후 같은 환경을 재현하기 쉽습니다.

```bash
npm install
```

### 2. UI 미리보기 — AWS·DB 연결 없이 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173/`에 접속합니다.

- Vite 개발 환경은 기본적으로 **미리보기 모드**로 실행되어 예시 도서·독서 기록을 표시합니다.
- `http://localhost:5173/?preview`에서도 미리보기를 확인할 수 있습니다.
- 실제 로그인·백엔드 API 흐름을 시험하려면 `http://localhost:5173/?login` 또는 `?live`를 사용합니다.
- 미리보기에서 수정한 데이터는 운영 RDS에 저장되지 않습니다.
- **프로덕션 빌드에서는 미리보기 인증 우회가 비활성화됩니다.**

### 3. 실제 서버 연동 테스트

실제 API 테스트에는 PostgreSQL DB와 카카오 API 키 등의 환경 설정이 필요합니다.

```bash
cp .env.example .env
```

`.env`의 예시 값들을 실제 개발·배포 환경에 맞게 변경합니다. 특히 `PGSSLROOTCERT`는 인증서 파일을 다운로드해 둔 **실제 절대경로**로 설정해야 합니다. 주요 변수는 `DATABASE_URL`, `PGSSLROOTCERT`, `JWT_SECRET`, `APP_ORIGIN`, `KAKAO_REST_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`입니다. `.env` 파일은 외부에 공개하거나 제출 ZIP에 포함하지 않습니다.

백엔드와 프런트엔드는 서로 다른 터미널에서 실행할 수 있습니다.

```bash
# 터미널 1: 백엔드 (기본 3001 포트)
npm run dev:api

# 터미널 2: 프런트엔드
npm run dev
```

**참고:** `vite.config.ts`에는 개발용 프록시가 설정되어 있어 프런트엔드의 `/api` 요청이 `http://127.0.0.1:3001`의 Express 백엔드로 전달됩니다. `?login` 또는 `?live`에서 실제 API를 시험하려면 백엔드 프로세스, DB 및 API 키를 함께 준비해야 합니다. 배포 환경에서는 Nginx가 `/api` 요청을 전달합니다.

### 4. 자동 테스트와 빌드 검증

```bash
npm test
npm run build
```

- `npm test`: 서버의 도서 추천, 중복 판정, 검색 유틸리티, 날짜 처리, Gemini 응답 관련 테스트 실행
- `npm run build`: TypeScript 검사 후 Vite 프로덕션 번들 생성 (`dist/`)
- `npm run preview`: 생성된 프런트엔드 번들의 미리보기 (백엔드 실행을 대체하지 않음)

### 5. 수동 기능 테스트 시나리오

1. **도서 검색**: 검색어 입력 → 검색 결과·정렬 → 상세 보기
2. **서재 관리**: 도서 등록 → 위시리스트 / 독서 중 / 완독 상태 전환 → 상태·제목 필터
3. **독서 기록**: 별점·한줄평·메모·기간 저장 → 새로고침 후 기록 유지 확인
4. **아카이브**: 도서 제목·저자·출판사·기록 내용·독서 기간으로 검색
5. **AI 추천**: 설문 응답 → 1차 추천 → 추가 추천 → 이전 추천 책과 중복되는지 확인 → 세션 관리
6. **계정 분리**: 다른 계정으로 로그인해 개인 서재·독서 기록이 섞이지 않는지 확인

운영 서버가 실행 중인 경우 다음 엔드포인트로 API 프로세스와 필수 설정 유무를 점검할 수 있습니다.

```bash
curl -fsS [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health)
```

이 응답은 **설정 유무를 표시할 뿐**, DB 실제 접속이나 외부 API의 정상 동작을 모두 보장하지 않습니다.

---

## 🔒 보안 및 운영 시 참고사항

- 비밀번호는 해시로 저장하며 세션 쿠키를 사용합니다.
- 실제 `.env`, 인증키, DB 비밀번호, 서버 개인키는 소스 ZIP에 포함하지 않습니다.
- HTTP/IP 기반 시연에서는 `COOKIE_SECURE=false`를 사용할 수 있으나, 공개 서비스에서는 **HTTPS와 보안 쿠키 설정**을 권장합니다.
- 비밀번호 변경은 지원하지만, 일반 사용자용 **이메일 기반 비밀번호 재설정 기능은 제공하지 않습니다.**
- AI 추천과 도서 검색은 외부 API의 사용 가능 여부와 호출 제한에 영향을 받으며 관련 비용이 발생할 수 있습니다.
- 본 프로젝트는 학습·시연 목적으로 제작되었으며, 지속적인 외부 공개 운영 전에는 보안·개인정보 처리·백업 체계를 점검해야 합니다.

---

## ✨ 프로젝트의 유용성 및 지향점

Bookly의 핵심 가치는 **책을 선택하는 어려움과 독서 경험을 꾸준히 관리하는 어려움을 하나의 서비스 안에서 줄이는 것**입니다. AI 추천은 사용자의 상황을 책 선택의 기준으로 구체화하고, 서재·기록·독서 분석은 읽은 경험이 사라지지 않고 다음 독서로 이어지도록 돕습니다.

향후에는 실제 사용자 평가를 통한 추천 품질 검증과 서비스 보안·접근성 개선 등을 통해, 이용자가 스스로 독서 취향을 이해하고 오래 사용할 수 있는 **개인화된 독서 플랫폼**으로 발전시키는 것을 목표로 합니다.
