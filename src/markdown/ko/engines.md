<script setup>
defineProps({ lastUpdate: String })
</script>

<p v-if="lastUpdate" class="last-update" style="font-weight: bold;">마지막 업데이트: {{ lastUpdate }}</p>

## Clickteam Fusion 2.5
Clickteam Fusion(옛 이름 Multimedia Fusion)은 Clickteam이 개발한 멀티미디어 소프트웨어 제작 도구입니다. 사용자가 이벤트 기반 프로그래밍으로 소프트웨어를 만들고 테스트할 수 있습니다. Five Nights at Freddy’s 시리즈를 비롯한 유명 게임이 Multimedia Fusion으로 제작되었습니다. Michał Gdaniec도 Mario Forever를 비롯한 게임을 이 도구로 만들었으며, 커뮤니티의 다른 제작자들도 이를 기반으로 팬 게임을 제작했습니다.

<a class="md-button" target="_blank" href="https://www.clickteam.com/web-shop">Clickteam Fusion 2.5 구매 (Clickteam.com)</a><a class="md-button" target="_blank" href="https://store.steampowered.com/app/248170/Clickteam_Fusion_25/">Clickteam Fusion 2.5 구매 (Steam)</a>

### Clickteam Fusion용 Mario Forever 엔진
#### Mario Forever Editor
MarioForeverEditorV1.cca는 Mario Worker 1.0 설치 프로그램에 포함된 소스 파일입니다. Multimedia Fusion에서 열더라도 게임 템플릿이나 엔진으로 바로 사용할 수 없으며 상당한 수작업 수정이 필요합니다. Multimedia Fusion 1.5의 한계로 한 프레임의 모든 이벤트가 메인 이벤트 목록에 포함되어 있어 유지보수와 추가 개발이 어렵습니다.

참고: Dunami의 Mario Forever Engine과는 다른 작품입니다.

#### World 10 Engine / Mario Forever Remake Engine
MarioForeverEditorV1.cca를 개선한 엔진으로, 바로 사용할 수 있는 가장 오래된 Mario Forever 엔진 중 하나입니다. 출시 당시 포함된 레벨에 따라 World 10 Engine 또는 Mario Forever Remake Engine으로 불립니다. 다른 엔진보다 유지보수와 추가 개발에 적합하지 않으며 Multimedia Fusion에 대한 탄탄한 이해가 필요합니다.

<AssetsEntry name="Mario Forever World 10 Engine" /><AssetsEntry name="Mario Forever Editor (MF Remake Engine)" />

#### Cloud Engine
Meteo Dream(옛 Team CE)이 MarioForeverEditorV1.cca를 기반으로 만들었습니다. 많은 플레이어가 사랑하는 원작의 특징을 유지하면서 사용 편의성과 안정성을 높이는 것이 목표입니다. 원작 콘텐츠 대부분에 자체 기능을 추가하면서도 깔끔하고 가볍습니다. Clickteam Fusion 2.5+의 하위 이벤트도 활용하여 비교적 사용하기 쉬운 엔진입니다.

<AssetsEntry name="Cloud Engine" variant="本体" /><AssetsEntry name="Cloud Engine" variant="Official Plugins" />

#### Feather Engine
TheMarioVariable이 MarioForeverEditorV1.cca를 전면 업데이트하여 만든 엔진입니다. v4.0 이전 클래식 Mario Forever 게임의 아이템, 그래픽, 스프라이트와 물리 요소를 모두 포함합니다. 기존 코드 구조를 상당 부분 유지하면서 Clickteam Fusion 2.5에 맞게 업데이트하고 코드를 이해하기 쉽게 정리했으며 안내도 추가했습니다. 전체 크기가 8 MB 미만이라 가벼워서 Feather Engine이라는 이름이 붙었습니다.

<AssetsEntry name="Mario Forever Feather Engine" />

#### Rainbow Engine
Lyh가 처음부터 새로 만든 Mario Forever 엔진으로, MarioForeverEditorV1.cca 기반 엔진과 세부 사항이 조금 다릅니다.

많은 오브젝트에 동작이 구현되어 있어 해당 오브젝트에 이벤트를 직접 작성할 수 있습니다. 따라서 새 적을 만들 때 복사와 붙여넣기로 반복 작업을 줄일 수 있습니다. 다만 Clickteam Fusion 2.5는 동작 안에서 그룹을 참조하지 못하므로 그룹 관련 이벤트는 메인 이벤트 목록에 남겨야 합니다.

입문하기 쉽고 Mario Forever 원작을 잘 재현합니다. 중국의 팬 게임 대부분이 이 엔진이나 그 파생 버전으로 만들어졌습니다.

<AssetsEntry name="Rainbow Engine" variant="含开始页" ver="0.10.7.1"/><AssetsEntry name="Rainbow Engine" variant="含开始页" ver="0.10.6.1"/>

#### Spectrum Engine
옛 이름은 Rainbow Engine Mod입니다. Rainbow Engine에 적, 장치, 파워업을 추가하고 오류를 수정하며 주요 콘텐츠 대부분을 영어로 현지화했습니다.

<AssetsEntry name="Spectrum Engine" variant="Ful MFA" /><AssetsEntry name="Spectrum Engine" variant="Level only MFA" />

#### Super Mario Ultra Edition
2020년 출시된 Clickteam Fusion 2.5+에서는 하위 이벤트와 동작 내부의 그룹 참조를 사용할 수 있게 되었습니다. dasasdhba가 제작한 이 엔진도 처음부터 만들어졌으며 Clickteam Fusion 2.5+의 구조와 기능을 잘 활용합니다. 엄격한 충돌 판정과 체계적인 시스템, 확장을 위한 다양한 인터페이스를 제공하지만 사용하려면 엔진 자체를 어느 정도 이해해야 합니다. 원작 재현보다 제작, 개발, 플레이의 편의성을 목표로 하며 2021년 이후 출시된 일부 중국 팬 게임에 사용되었습니다.

<AssetsEntry name="Super Mario Ultra Edition" variant="Full" /><AssetsEntry name="Super Mario Ultra Edition" variant="Mod" />

#### Factory Engine
DET Factory의 팬 게임 <a href="https://download.marioforever.net/mf-games.html?design=next&id=mf%3A%3AMario+Forever+Irrational+Travel%3A%3ADET+Factory">Mario Forever Irrational Travel</a>에 사용된 엔진입니다. Rainbow Engine을 기반으로 여러 최적화가 적용되었습니다.

<AssetsEntry name="Factory Engine" />

#### 기타 엔진
Dunami의 Mario Forever Engine, dasasdhba의 Super Mario Ultra Engine, MarioX7의 Geography Engine Ultimate 등이 있지만 자주 사용되지는 않습니다.

<a class="md-button" target="_blank" href="https://file.marioforever.net/mario-forever/engines">더 많은 Mario Forever 엔진 보기</a>

## Godot Engine
Godot은 2D 및 3D 게임을 만들 수 있는 오픈 소스 게임 엔진입니다. 노드 기반 구조로 게임을 설계하며 C++, C#, GDScript 등 여러 프로그래밍 언어를 지원합니다.

<a class="md-button" target="_blank" href="https://godotengine.org/">Godot Engine 공식 웹사이트</a>

강력한 개발 플랫폼이지만 엔진 자체, 프로그래밍, Mario Forever 게임과 템플릿을 폭넓게 이해해야 해서 학습 난도가 비교적 높습니다.

Godot이 널리 사용되면서 커뮤니티에서도 Godot용 Mario Forever 게임 템플릿을 만들고 있습니다. 현재 가장 널리 쓰이는 것은 Meteo Dream이 만든 Godot 4용 Thunder Engine이며, ChloePrime의 Mario Forever Mole Editor도 있습니다.

<AssetsEntry name="Thunder Engine" /><AssetsEntry name="Mario Forever Mole Editor" />
