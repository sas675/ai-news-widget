# AI 뉴스 24h

최근 24시간 AI 뉴스 헤드라인만 보여주는 설치형 웹앱(PWA).
GitHub Actions가 20분마다 RSS를 수집해 `public/news.json`을 갱신하고 GitHub Pages로 배포합니다. 서버 비용 없음.
헤드라인·링크·출처·시각만 저장하며 기사 본문은 저장하지 않습니다.

## 1. 배포 (약 10분)
1. GitHub에 새 저장소를 만들고 이 폴더를 올립니다 (`main` 브랜치).
2. 저장소 **Settings → Pages → Source: GitHub Actions** 로 설정합니다.
3. **Actions 탭 → Update news and deploy → Run workflow** 로 첫 실행을 합니다.
4. `https://<계정>.github.io/<저장소>/` 가 앱 주소입니다. 이후 자동 갱신됩니다.

> 첫 실행 로그에서 `feeds ok: N/7`을 확인하세요. 실패한 RSS 주소는 `scripts/fetch-news.mjs`의 `FEEDS`에서 고치거나 빼면 됩니다.
> 공개 저장소는 Actions가 무료입니다. 60일간 저장소 활동이 없으면 예약 실행이 멈추니 가끔 수동 실행하세요.

## 2. 사용자가 바로 설치하는 방법 (스토어 없이)
- Android/Windows/Mac Chrome·Edge: 주소창의 설치 아이콘 또는 앱 안의 **설치** 버튼
- iPhone: Safari → 공유 → **홈 화면에 추가**

## 3. 앱 옵션과 알림
- 앱이 열려 있는 동안 5분마다 뉴스를 다시 불러옵니다. 화면에 다시 돌아오면 즉시 갱신합니다.
- **설정 → 표시 언어**에서 English/한국어를 선택합니다. 한국어 제목을 MyMemory로 보내 번역하며, 번역에 실패하면 원문을 표시합니다.
- **설정 → 배경 투명도**는 기본 60%입니다. PWA 창 바깥의 다른 앱을 비추는 운영체제 수준의 투명도는 브라우저가 지원하지 않습니다.
- **설정 → 새 뉴스 팝업 켜기**를 누르고 브라우저 알림 권한을 허용하면 새 헤드라인을 팝업으로 알립니다. 웹 푸시 서버가 없으므로 앱이 열려 있는 동안에만 새 뉴스를 확인합니다.
- **설정 → 항상 위 미니창 열기**는 Document Picture-in-Picture를 지원하는 브라우저에서 미니창을 띄웁니다. 사용자가 직접 열어야 하며, 미니창은 열려 있는 동안 다른 창 위에 표시됩니다. 일반 PWA 창 자체를 강제로 항상 위로 고정할 수는 없습니다.

## 4. 앱 스토어 등록
1은 PWA가 배포된 HTTPS 주소가 필요합니다. 아래는 모두 **본인 계정으로 직접 제출**해야 합니다.

| 스토어 | 방법 | 계정/비용 |
|---|---|---|
| Google Play | [PWABuilder](https://www.pwabuilder.com) 에 주소 입력 → Android 패키지(AAB) 다운로드 → Play Console 업로드. 안내에 따라 `assetlinks.json`을 `public/.well-known/`에 추가 | Play 개발자 계정 1회 $25 |
| Microsoft Store (Windows) | PWABuilder → Windows 패키지 → Partner Center 업로드 | 개인 계정 무료~소액 |
| Apple App Store (iOS/Mac) | PWABuilder → iOS 패키지(Xcode 프로젝트) → Mac에서 Xcode로 빌드·제출 | Apple Developer 연 $99, Mac 필요 |

주의: Apple 심사는 "웹사이트를 감싼 앱"에 엄격합니다(가이드라인 4.2). 알림, 오프라인 등 앱다운 기능을 더하면 통과 가능성이 높아집니다.
스토어 설명에는 "뉴스 헤드라인 모음이며 기사는 각 언론사 사이트에서 열립니다"라고 밝히세요.

## 5. 개발
```
npm test          # 파서/중복제거 테스트
npm run fetch     # news.json 수동 갱신
npm run serve     # public/ 로컬 확인
```
