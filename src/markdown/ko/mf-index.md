<script setup>
import OriginalMfTable from '../../components/DesignMfTable.vue'
import NxGallery from '../../components/next/NxGallery.vue'

defineProps({ lastUpdateEn: String })
const imagesOriginal = [
  '/data/mf-index/title.webp', '/data/mf-index/World_3-2.webp',
  '/data/mf-index/World_3-4.webp', '/data/mf-index/World_4-1.webp',
  '/data/mf-index/6-3.webp', '/data/mf-index/8-3.webp',
  '/data/mf-index/8-4.webp', '/data/mf-index/Hardcore_2-3.webp',
  '/data/mf-index/World_GRYo2_-1.webp', '/data/mf-index/LostMap-4.webp',
]
</script>

<p v-if="lastUpdateEn" class="last-update" style="font-weight: bold;">마지막 업데이트: {{ lastUpdateEn }}</p>

## Mario Forever: Community Edition 다운로드
**추천합니다.** 비교적 최신 컴퓨터에 적합하며 컨트롤러와 높은 프레임 속도를 지원합니다. 플레이 경험을 조절하는 기능과 캐릭터 스킨 변경, 루이지 플레이도 제공됩니다.

비공식 Android 이식판도 있습니다.

<MfGamesEntry name="Mario Forever: Community Edition" /><MfGamesEntry name="Mario Forever: Community Edition Android" />

## Mario Forever Remake 다운로드
대부분의 Windows 컴퓨터에 적합합니다. 일부 최신 컴퓨터에서는 원작보다 잘 실행되며 팬이 제작한 월드도 추가되어 있습니다. 유럽판(PAL)과 중국판의 두 계열이 있습니다.

<MfGamesEntry name="Mario Forever Remake (PAL)" /><MfGamesEntry name="Mario Forever Remake" /><MfGamesEntry name="Mario Forever Advance Remake" />

## 오리지널 Mario Forever 다운로드
원작의 경험을 그대로 즐기고 싶은 분을 위한 버전입니다. 4.4 이전 버전은 표준 렌더링 모드에서 50 FPS로 실행되므로 Windows 7 이상에서 원활하게 작동하지 않을 수 있습니다. 5.0 이후 버전은 전반적인 평가가 좋지 않으므로 궁금한 경우에만 사용해 보세요.

변경 기록은 [위키](https://en.wiki.marioforever.net/wiki/Mario_Forever)에서 확인할 수 있습니다.
<OriginalMfTable lan="ko" />
<div class="foot-note" style="font-size:12px">

1. v1.16.1은 리소스를 Windows 디렉터리에 설치하므로 포터블 압축본이 없습니다. v7.02_30에는 설치 프로그램이 없습니다.
2. v3.50과 v3.51은 구분을 위해 붙인 번호이며 둘 다 v3.5의 서로 다른 빌드입니다. v3.50 설치 프로그램은 중국에서 재패키지한 것입니다. 이 버전에는 World 4-2에서 진행이 막히는 오류가 있었으며 v3.51에서 수정되었습니다.
3. v5.011과 v5.013은 v5.01과 같고, v5.08b는 v5.08과 같습니다. v4.15, v5.9, v5.9s에는 각각 시간 기록이 다른 설치 프로그램 두 개가 있지만 설치되는 파일은 동일합니다.
4. v5.9s, v5.9t, v5.9r은 구분을 위한 번호이며 v5.9의 서로 다른 빌드입니다. v5.9r의 r은 작동하지 않는 이 버전에 붙은 ridiculous라는 표현을 뜻합니다. 실행 파일의 시간 기록은 2013-01-18이고 설치 프로그램은 [2014-06-26에 배포된 것으로 보입니다](https://archive.marioforever.net/post/3258680750.html).
5. v6.0부터 공식 버전 번호가 다소 혼란스러워 구분을 위해 v6.0, v6.01, v6.1, v6.11로 표기합니다. 모두 "v6.0 Beta"의 서로 다른 빌드입니다.
6. v6.1과 v6.11 파일은 Softendo가 배포한 Super Mario Forever 2016 Pack에서 가져왔습니다. v6.1에는 2017년에 재패키지한 설치 프로그램도 있습니다.
7. v6.000027(2018)은 "Mario Forever 6.00 Fixed Version"이라고도 불리며, Softendo가 v7.02 이후에 이 버전을 배포한 이유는 알려져 있지 않습니다.
8. v7.02e 설치 프로그램의 원래 이름은 `super-mario-forever-v702e.exe`입니다. 설치된 파일에는 2019-01-28에 수정된 `MarioForever 7.02 Beta.exe`가 포함되지만, 이는 "Softendo Games Steam" 창을 여는 실행기일 뿐 게임 본체가 아닙니다. v7.02e의 게임 실행 파일은 v7.02_31 Beta와 동일합니다.
9. Advance v4.4(2011)의 출시일은 게임 실행 파일의 수정 날짜를 의미합니다.
10. 포터블 버전에서는 아이콘, URL 바로가기, 제거 프로그램과, 애드웨어를 모두 제거했습니다.
</div>

### 스크린샷
<NxGallery :images="imagesOriginal" alt="Mario Forever" :max-height="480" :autoplay="3000" />

## 오리지널 Mario Forever의 모드 다운로드
원작을 기반으로 한 여러 모드가 알려져 있습니다.

<MfGamesEntry name="Mario Forever v1.16.1 Mod" /><MfGamesEntry name="Mario Forever v4.4 Fixed Speedrun Edition" />

## New Super Mario Forever 다운로드
New Super Mario Forever(일반적으로 New Super Mario Forever 2012라고도 불림)는 Softendo가 개발하여 2012년에 출시한 마리오 팬 게임으로, Mario Forever의 공식 후속작입니다. 원작과 완전히 다른 그래픽과 새로운 적, 파워업, 월드가 특징입니다. **2013-03-04** 출시 버전을 추천합니다.

짜증을 유발하는 일부 요소를 제거하고 여러 부분을 조정한 모드도 있습니다.

<SoftendoEntry name="New Super Mario Forever" ver="2013-03-04" download="portable" /><MfGamesEntry name="New Super Mario Forever 2012: Slightly-Fixed Plus Edition" />

## 자주 묻는 질문
**Q: Mario Forever는 안전한가요? 바이러스가 있다는 말을 들었습니다.**  
**A:** 여전히 "악성 코드로 가득한 게임"이라고 믿는 사람이 많지만 실제 상황은 더 복잡합니다. 게임 자체에는 기존 의미의 바이러스가 **포함되어 있지 않습니다**. 일부 버전의 설치 프로그램에는 Internet Explorer 광고 추가 기능인 "Mario Forever Toolbar"가 포함되어 있습니다. 이는 불편하고 원치 않는 애드웨어이지만 바이러스로 분류되지는 않습니다.  
다만 연구자들이 지적한 실제 보안 문제도 있습니다. [Cyble](https://cyble.com/blog/trojanized-super-mario-game-installer-spreads-supremebot-malware/)에 따르면 특정 *super-mario-forever-v702e* 설치 프로그램이 변조되어 XMR 채굴기, SupremeBot 채굴 클라이언트와 오픈 소스 Umbral 정보 탈취 프로그램이 포함되었습니다. 이것이 바이러스 소문의 한 원인으로 보입니다.  
**중요:** 이 사이트에서 제공하는 버전에는 Cyble이 확인한 악성 프로그램이 포함되어 있지 않습니다. 제공 중인 설치 프로그램은 검토를 거쳐 안전한 것으로 판단되었습니다. 일부 설치 프로그램에는 "Mario Forever Toolbar"가 포함되지만 설치 과정에서 선택 해제할 수 있습니다.  
또한 일부 버전에는 `mariocoins.com`과 `broshome.com` 링크가 있습니다. 이 도메인은 더 이상 원래 소유자가 관리하지 않으며 무관한 제3자가 인수했습니다. 신뢰할 수 없거나 위험할 수 있는 콘텐츠로 연결될 수 있습니다. 게임 내 "Get Secrets" 또는 "Get Coins" 메뉴나 설치 프로그램이 만든 URL 바로가기로 접근할 수 있으나, **이 링크를 열지 않는 것을 강력히 권장합니다.**  
걱정을 덜 수 있도록 도구 모음이 포함되지 않고 URL 바로가기와 불필요한 내용을 제거한 포터블 버전도 제공합니다. 또는 악성 코드가 없는 팬 제작 리메이크인 Mario Forever Remake나 Mario Forever: Community Edition을 선택할 수도 있습니다.
