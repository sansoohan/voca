# Vocabook

Vocabook은 영어 표현을 모아 두고 한 화면씩 넘겨 읽는 웹 단어장입니다. 화면 높이에 맞춰 한 페이지에 들어갈 항목 수를 조절하므로 긴 목록도 스크롤 없이 읽을 수 있습니다.

상황만 보고 영어로 말해 본 뒤, **1줄에서 2줄로 바꿔 표현을 확인하고 3줄로 바꿔 예문까지 읽어 보세요.** 종이로 복습할 때는 원하는 항목만 골라 A4로 인쇄하거나 PDF로 저장할 수 있습니다.

## 첫 단어장 만들기

1. 이메일로 가입하거나 Google 계정으로 로그인합니다. 처음에는 기본 단어장 `default.txt`가 열립니다.
2. 오른쪽 위 **☰ → 단어장 수정**을 선택합니다.
3. 편집 화면에서 **☰ → 고급 에디터로 변경**을 선택하고 아래 세 줄을 붙여 넣습니다.
4. **저장**을 누른 뒤 읽기 화면에서 **☰ → 단어당 표시 줄 수**를 바꿔 봅니다.

```plaintext
{잠깐 쉬고 싶을 때}\nI could use a break. — 좀 쉬었으면 좋겠어.\n→ I've been at this for hours. I could use a break.
{도움을 부탁할 때}\nCould you give me a hand? — 좀 도와줄래?\n→ Could you give me a hand with these boxes?
{누군가에게 필요한 걸 마련해 줄 때}\nprovide (STH) — (무언가를) 제공하다\n→ The hotel provides free Wi-Fi.
```

| 표시 설정 | 첫 번째 항목에서 보이는 내용 |
| --- | --- |
| 1줄 | {잠깐 쉬고 싶을 때} |
| 2줄 | {잠깐 쉬고 싶을 때}<br>I could use a break. — 좀 쉬었으면 좋겠어. |
| 3줄 | {잠깐 쉬고 싶을 때}<br>I could use a break. — 좀 쉬었으면 좋겠어.<br>→ I've been at this for hours. I could use a break. |

고급 에디터에서 **Enter**를 누르면 다음 항목이 시작됩니다. 같은 항목 안에서 줄을 바꾸려면 역슬래시와 소문자 n을 붙여 `\n`으로 입력하세요. 표시 줄 수를 줄여도 숨겨진 내용은 그대로 남습니다.

## 단어장 편집과 공유

읽기 화면에서 **☰ → 내 단어장들 → 새 단어장**을 선택하면 주제별로 단어장을 만들 수 있습니다. 만든 단어장을 선택하고 **이동**을 눌러 엽니다.

**간편 에디터**에서는 항목을 하나씩 추가·수정·삭제합니다. 참고할 글이 있으면 **링크** 칸에 주소를 넣으세요. 읽기 화면에서 해당 항목을 누르면 연결한 글이 열립니다.

**고급 에디터**에서는 여러 항목을 한꺼번에 붙여 넣고 순서를 바꿀 수 있습니다. 읽기용 단어장이라면 첫 줄에 표현과 뜻을, 둘째 줄에 예문을 적어 보세요. 아래 예시에서 `SO`는 사람, `STH`는 사물이나 내용을 뜻합니다.

```plaintext
give (SO) a hand [with (STH)] — (SO)를 도와주다\n→ Can you give me a hand with dinner?
talk [to (SO) [about (STH)]] — (SO)와 (STH)에 대해 이야기하다\n→ I talked to her about the trip.
```

새 단어장의 기본 설정은 **비공개**입니다. 공유하려면 편집 화면에서 **☰ → 전체공개로 전환**을 누르고 읽기 화면의 주소를 전달하세요. 공개 범위는 전환 즉시 반영됩니다. 편집한 내용은 **저장**을 눌러 반영합니다.

## 읽기와 복습

화면 왼쪽과 오른쪽을 눌러 페이지를 넘기거나 하단에 페이지 번호를 입력해 이동합니다. 하단의 **페이지당** 메뉴에서 한 번에 볼 항목 수도 직접 정할 수 있습니다.

첫 단어장을 1줄로 바꾼 뒤 **단어 검색**에 `hand`를 입력해 보세요. 숨겨진 둘째 줄도 검색하므로 `{도움을 부탁할 때}`가 나옵니다. 이 상태에서 **단어 섞기**를 선택하면 검색 결과만 섞입니다. 검색어를 바꾸면 섞기가 해제되고 첫 페이지로 돌아갑니다.

| 어디에서 섞나요? | 무엇이 바뀌나요? |
| --- | --- |
| 읽기 화면 → 단어 섞기 | 읽는 순서를 북마크에 저장합니다. **단어 섞기 해제**를 누르면 원래 순서로 돌아갑니다. |
| 편집 화면 → 단어 랜덤섞기 | 편집 중인 목록을 섞습니다. **저장**을 누르면 원본 순서와 순번도 바뀝니다. |
| 인쇄 미리보기 → 섞기 | 이번 인쇄물의 순서만 바뀝니다. |

북마크에는 단어장별로 읽던 위치, 표시 줄 수, 검색어, 섞은 순서가 저장됩니다. 로그인하면 계정에, 로그인하지 않고 공개 단어장을 읽으면 현재 브라우저에 저장됩니다. **☰ → 최근에 본 단어장들**에서 다시 열 수 있습니다.

## 인쇄와 PDF 저장

1. 읽기 화면에서 **단어당 표시 줄 수**를 정하고 **☰ → 단어장 인쇄**를 엽니다. 예를 들어 첫 단어장을 2줄로 설정하면 상황과 표현까지만 인쇄됩니다. 둘째 줄이 없는 항목은 그 자리가 빈칸으로 남습니다.
2. **인쇄 범위**에서 전체 단어장, 검색 결과, 현재 화면 또는 원본 번호 지정을 선택합니다. 검색 결과는 검색 중일 때만 표시됩니다.
3. 용지 방향과 글자 크기, 단 구성을 정합니다. A4 세로·가로, 9~16pt, 1단·2단을 지원하며 **체크칸**과 **흑백**을 선택할 수 있습니다.
4. **인쇄 / PDF 저장**을 누르고 브라우저 인쇄 창에서 프린터 또는 PDF 저장을 선택합니다.

### 여러 구간을 한 번에 인쇄하기

예를 들어 `1~20번`과 `81~100번`을 뽑으려면 **원본 번호 지정**에서 첫 범위를 입력한 뒤 **+ 범위 추가**로 두 번째 범위를 넣으세요. 번호는 단어장에 저장된 항목의 순번입니다. 범위가 겹치면 같은 항목은 한 번만 인쇄됩니다.

### 미리보기와 괄호 색상

미리보기에서 페이지 번호를 입력하고 Enter를 누르면 해당 페이지로 이동합니다. **읽던 위치**를 누르면 읽기 화면에서 보던 항목으로 돌아갑니다. 확대와 축소는 PC에서 Ctrl을 누른 채 마우스 휠을 돌리거나, 터치 화면에서 두 손가락을 벌리거나 오므리면 됩니다.

컬러 인쇄에서 소괄호 `()`는 주황색, 중괄호 `{}`는 자홍색입니다. 중첩된 대괄호 `[]`는 바깥쪽부터 파랑, 초록, 보라, 빨강, 청록 순으로 반복합니다. 줄이 바뀌어도 서로 짝이 되는 대괄호의 색은 같습니다.

## 참고 자료

<details>
<summary><strong>단어장 파일 형식</strong></summary>

단어장 파일은 한 행에 한 항목을 저장합니다. 고급 에디터에 내용만 입력해도 저장할 때 작성 시각과 순번을 채웁니다.

```plaintext
내용/|/링크/|/작성 시각/|/순번
```

- `/|/`는 필드를 구분합니다. 링크를 생략할 수 있으며, 링크를 직접 넣을 때는 `내용/|/링크`까지만 입력해도 됩니다.
- `\n`은 항목 안에서 표시할 줄을 나눕니다. 읽기 화면과 인쇄에는 앞에서부터 최대 3줄까지 표시합니다.
- 저장할 때 비어 있는 행을 제거하고 위에서부터 순번을 다시 매깁니다.
- 첫 줄에 `표현 — 뜻`처럼 대시 양옆에 공백을 넣으면 인쇄물에서 표현과 뜻을 구분해 표시합니다.

</details>

<details>
<summary><strong>개발 환경과 로컬 실행</strong></summary>

React와 TypeScript로 작성한 Vite 웹 앱입니다. 화면 구성에는 Bootstrap을 사용합니다.

| 구성 요소 | 역할 |
| --- | --- |
| Firebase Authentication | 이메일 및 Google 로그인 |
| Cloud Storage for Firebase | 단어장 원문과 공개 범위 저장 |
| Firebase Realtime Database | 로그인한 사용자의 북마크 저장 |
| IndexedDB | 단어장 캐시, 최근에 연 내 단어장, 비로그인 북마크 저장 |

### 실행 준비

Node.js, npm, Firebase CLI와 프로젝트의 `package.json`, Vite 설정, `firebase.json`이 필요합니다. 프로젝트 루트에서 `npm install`로 의존성을 설치합니다.

[Firebase 초기화 코드](src/constants/firebase.ts)에 맞춰 `.env.localdev`에 개발용 Firebase 웹 앱의 설정값을 입력합니다.

```dotenv
VITE_VOCA_ENV=localdev
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_FIREBASE_FUNCTIONS_REGION=
```

`VITE_VOCA_ENV`가 `localdev`이거나 비어 있으면 앱은 Firebase 에뮬레이터에 연결합니다. `firebase.json`의 `emulators`에 `auth`, `database`, `firestore`, `functions`, `storage`의 포트가 설정되어 있는지 확인하세요.

먼저 Firebase 프로젝트를 설정한 터미널에서 에뮬레이터를 실행합니다.

```bash
firebase emulators:start
```

다른 터미널에서 개발 서버를 실행한 뒤 Vite가 출력한 로컬 주소를 엽니다.

```bash
npx vite --mode localdev
```

운영용 설정 파일 `.env.prod`를 준비한 경우 다음 명령으로 정적 파일을 빌드할 수 있습니다. 운영 설정에는 `VITE_VOCA_ENV=prod`를 지정합니다.

```bash
npx vite build --mode prod
```

### 주요 소스

- [단어장 읽기와 북마크](src/pages/WordListPage/Provider.tsx)
- [화면 크기에 따른 페이지 구성](src/pages/WordListPage/components/WordListFrame/index.tsx)
- [간편·고급 에디터](src/pages/WordEditPage.tsx)
- [인쇄 범위와 미리보기](src/pages/WordListPage/components/WordbookPrint/index.tsx)
- [인쇄용 문서와 괄호 표시](src/pages/WordListPage/components/WordbookPrint/Paper.tsx)

</details>
