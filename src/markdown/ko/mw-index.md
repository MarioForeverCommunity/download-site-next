<script setup>
defineProps({ lastUpdate: String })
const imagesSmwp = [
  '/data/mw-index/smwp-title.webp', '/data/mw-index/smwp-editor.webp',
  '/data/mw-index/smwp-blocks.webp', '/data/mw-index/smwp-musicselector.webp',
  '/data/mw-index/smwp-additional.webp', '/data/mw-index/smwp-decade.webp',
  '/data/mw-index/smwp-nightsand.webp', '/data/mw-index/smwp-classicepic.webp',
  '/data/mw-index/smwp-muitfaceted.webp',
]
</script>

Mario Forever에는 일반적으로 Mario Worker라고 부르는 여러 공식 및 비공식 레벨 에디터가 있습니다.

<p v-if="lastUpdate" class="last-update" style="font-weight: bold;">마지막 업데이트: {{ lastUpdate }}</p>

## 오리지널 Mario Worker 다운로드
Mario Worker(옛 이름 Mario Forever Editor)는 Buziol Games(Softendo)가 개발한 Mario Forever 레벨 에디터입니다. 사용자가 직접 레벨을 만들고 편집하고 업로드하고 다운로드하고 플레이할 수 있습니다. 근본적으로 다른 두 계열인 Mario Worker 1.0과 1.1이 있으며, 중국 커뮤니티에서는 후자를 Mario Worker 4.x라고 통칭하기도 합니다.

<SoftendoEntry name="Mario Worker 1.0" download="portable" /><SoftendoEntry name="Mario Worker 1.1" ver="2011" download="portable" />

Mario Worker 1.0은 2004년에 출시되었으며 Multimedia Fusion 1.5로 만들어졌습니다. 제작자가 의도치 않게 공개한 소스 코드는 오늘날 많은 팬 게임의 기원이 되었습니다. 작동은 하지만 완성도가 낮고 여러 오류가 있습니다. 이후 등장한 Mario Worker Remake는 이 소스 코드를 기반으로 하며 현재 가장 인기 있는 파생 버전 중 하나입니다. 1.0의 존재는 2012년 무렵까지 커뮤니티에 거의 알려지지 않았습니다.

Mario Worker 1.1은 별도로 다시 개발한 에디터입니다. 최초 빌드는 Game Maker 6으로 제작되어 2006년 Mario Forever 4.0에 포함되었습니다. 1.0과 달리 물리 동작, 게임 방식, 그래픽이 원작과 1.0에서 크게 달라져 플레이어가 적응하기 어려웠습니다. 초기 빌드에는 오류가 많았고 수정 없이 Windows Vista 이상에서 정상적으로 실행되지 않았습니다. 2008년에는 Game Maker 7로 업그레이드하고 몇 가지 문제를 수정한 버전이 Mario Forever 4.1에 포함되었습니다. 중국 커뮤니티에서는 포함된 게임 버전을 따라 각각 Mario Worker 4.0과 4.1이라고 부릅니다. 2009년에는 Softendo로 이름을 바꾼 Buziol이 1.1의 독립 설치 프로그램을 공개했으며, Mario Forever 4.4 출시 시기와 가까워 비공식적으로 Mario Worker 4.4라고 불렸습니다. 이 최종 버전은 Broshome을 Softendo로 바꾼 것을 제외하면 4.1과 거의 같습니다.

## Mario Worker Remake 다운로드
TheMarioVariable이 Mario Worker 1.0 레벨 에디터를 전면 개편한 작품입니다.

<AssetsEntry name="Mario Worker Remake" />

오브젝트, 적, 배경, 음악과 자동 스크롤 및 배경 그라데이션 편집 등 여러 기능이 추가되었습니다. 처음에는 Mario Forever Remake와 함께 배포되었지만 v3.0부터 독립 에디터로 출시됩니다.

## Super Mario Worker Project 다운로드
Super Mario Worker Project는 INNOVATION LEAP이 Game Maker 8로 개발한 Mario Worker 1.1 기반 레벨 에디터입니다.

<SmwpEntry :images="imagesSmwp" lan="en" />

원래의 물리 동작과 레벨 형식 구조를 유지하면서 새로운 요소를 추가하고 여러 오류를 수정했습니다. 기본 저장 형식은 .smwl이며 이전 Super Mario Worker Project 버전 및 Mario Worker 1.1의 .mfl 레벨을 불러올 수 있지만 .mfl로 저장할 수는 없습니다.

v1.7.13-beta1부터 개선된 [Game Maker 8.2](https://gm82.cherry-treehouse.com/)를 사용하며 오픈 소스로 공개되어 있습니다.

## Mario Worker: Community Edition 다운로드
Meteo Dream이 Godot 4의 Thunder Engine을 기반으로 개발한 Mario Forever 레벨 에디터입니다. 현재 프로토타입 단계입니다.

<AssetsEntry name="Mario Worker: Community Edition" variant="Windows" /><AssetsEntry name="Mario Worker: Community Edition" variant="Linux" />

## 다른 Mario Worker 파생 버전
### Mario Worker 2
Rubis et Cie가 GameMaker Studio 1으로 개발한 Mario Worker 1.1과 비슷한 에디터입니다. 1.1이나 다른 파생 버전과 호환되지 않습니다.

<AssetsEntry name="Mario Worker 2" variant="v2.2" />

### Mario Constructor Master
Rubis et Cie와 TheMarioVariable이 C++로 개발한 Mario Worker 2의 후속작입니다. 오픈 소스로 공개되어 있습니다.

<AssetsEntry name="Mario Constructor Master" variant="Portable" ver="v2.4" />

### Mario Worker Android
Alexandro Games가 Mario Worker 1.0을 기반으로 개발한 에디터입니다. 다른 1.0 기반 에디터와는 호환되지 않습니다.

<AssetsEntry name="Mario Worker Android" variant="v1.5" />

### Mario Constructor Forever
glider521al이 GameMaker 7로 만든 Mario Forever 스타일의 에디터입니다. 물리 동작은 원작이나 Mario Worker 1.1와 다릅니다.

<AssetsEntry name="Mario Constructor Forever" />

## 자주 묻는 질문
**Q: Mario Worker 레벨은 어디에서 다운로드하나요?**  
**A:** 현재 [Mario Worker 1.1 및 Super Mario Worker Project 카탈로그](mw-levels.html)와 [Mario Worker Remake 카탈로그](mwr-levels.html)를 운영하고 있습니다. 후자에는 [Mario Worker Database](https://marioworkerdatabase.altervista.org/)와 다른 커뮤니티 출처의 작품이 포함됩니다. 데이터베이스의 레벨은 대부분 추가되었지만 **다른 출처의 작품 일부가 빠져 있어 카탈로그는 아직 완전하지 않습니다.** 다른 파생 버전의 레벨은 현재 제공하지 않지만 YouTube, Discord 서버, Mario Forever 포럼 등에서 검색할 수 있습니다.

**Q: Mario Worker Remake에서 Mario Worker 1.0 레벨을 사용할 수 있나요?**  
**A:** 일부 파생 버전이 원작을 기반으로 하더라도 일반적으로 서로 호환되지 않습니다. 주요 예외는 Mario Worker 1.1 레벨을 지원하는 Super Mario Worker Project입니다. 원칙적으로 레벨 제작에 사용한 버전으로 플레이하는 것을 권장합니다.

## Mario Worker 레벨 파일 형식
- `mfs` — Mario Worker 1.0(레벨), Mario Worker 1.1(시나리오), Super Mario Worker Project v0.x(시나리오), Mario Worker Remake v1.2~v2.1.0.5(레벨)
- `mfl` — Mario Worker 1.1(레벨), Super Mario Worker Project v0.x(레벨)
- `mfes` — Mario Worker Remake v2.5(레벨)
- `mfel` — Mario Worker Remake v3.0(레벨)
- `mfsc` — Mario Worker Remake v2.5+(시나리오)
- `mfem` — Mario Worker Remake v2.5+(맵)
- `smwl` — Super Mario Worker Project v1.x(레벨)
- `smws` — Super Mario Worker Project v1.x(시나리오)
- `smwp` — Super Mario Worker Project v1.4 이상(보호된 시나리오)
- `scn` / `tscn` — Mario Worker: Community Edition(레벨)
- `mwl` — Mario Worker 2(레벨)
- `mws` — Mario Worker 2(시나리오)
- `mlws` — Mario Worker Android(레벨)
- `mwws` — Mario Worker Android(시나리오)
- `cml` — Mario Constructor Master(레벨)
- `cms` — Mario Constructor Master(시나리오/스위트)
- `cmw` — Mario Constructor Master(맵/월드)
