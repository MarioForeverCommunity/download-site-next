<script setup>
defineProps({ lastUpdate: String })
</script>

<p v-if="lastUpdate" class="last-update" style="font-weight: bold;">最終更新：{{ lastUpdate }}</p>

## Clickteam Fusion 2.5
Clickteam Fusion（旧称Multimedia Fusion）は、Clickteamが開発したマルチメディアソフト制作ツールです。ユーザーはイベントベースのプログラミングを使って独自のソフトウェアを制作・テストできます。Five Nights at Freddy'sシリーズをはじめ、多くの有名なゲームがMultimedia Fusionで制作されました。Michał GdaniecがMario Foreverを含むゲームを制作し、他のコミュニティメンバーがファンゲームを制作する際にも使用されています。

<a class="md-button" target="_blank" href="https://www.clickteam.com/web-shop">Clickteam Fusion 2.5を購入（Clickteam.com）</a><a class="md-button" target="_blank" href="https://store.steampowered.com/app/248170/Clickteam_Fusion_25/">Clickteam Fusion 2.5を購入（Steam）</a>

### Clickteam Fusion向けMario Foreverエンジン
#### Mario Forever Editor
MarioForeverEditorV1.ccaはMario Worker 1.0のインストーラーに同梱されたソースファイルです。Multimedia Fusionで開いても、そのままゲームテンプレートとして利用することはできず、大幅な手動修正が必要です。Multimedia Fusion 1.5の制約により、1つのフレームのすべてのイベントがメインのイベントリストに置かれているため、保守や追加開発が困難です。

注：DunamiのMario Forever Engineとは別物です。

#### World 10 Engine / Mario Forever Remake Engine
MarioForeverEditorV1.ccaを改良した、直接利用できる最も初期のエンジンの一つです。公開時に含まれていたレベルによって、World 10 EngineまたはMario Forever Remake Engineと呼ばれます。他のエンジンと比べると保守や追加開発に向かず、Multimedia Fusionに関する十分な知識が必要です。

<AssetsEntry name="Mario Forever World 10 Engine" /><AssetsEntry name="Mario Forever Editor (MF Remake Engine)" />

#### Cloud Engine
Meteo Dream（旧Team CE）がMarioForeverEditorV1.ccaを基に制作しました。親しまれてきた原作を受け継ぎながら、使いやすさと安定性を高めることを目指しています。原作の内容をほぼ収録し、独自機能を加えつつシンプルで軽量です。Clickteam Fusion 2.5+のサブイベントも活用しており、比較的扱いやすいエンジンです。

<AssetsEntry name="Cloud Engine" variant="本体" /><AssetsEntry name="Cloud Engine" variant="Official Plugins" />

#### Feather Engine
TheMarioVariableがMarioForeverEditorV1.ccaを全面的に更新したエンジンです。v4.0より前のクラシック作品のアイテム、グラフィック、スプライト、物理要素を収録しています。元のコード構造を多く残しながらClickteam Fusion 2.5向けに更新し、コードを分かりやすくして説明も追加しています。全体で8 MB未満という軽さが名前の由来です。

<AssetsEntry name="Mario Forever Feather Engine" />

#### Rainbow Engine
虹原つばさ（Lyh）が完全にゼロから制作したエンジンで、MarioForeverEditorV1.ccaベースのエンジンとは細部が多少異なります。

多くのオブジェクトにビヘイビアーが用意されており、イベントを直接記述できます。新しい敵を作る際にはコピー＆ペーストによる繰り返し作業を減らせます。ただしClickteam Fusion 2.5ではビヘイビアー内でグループを参照できないため、グループ関連のイベントはメインのイベントリストに置く必要があります。

導入しやすく、原作の再現度も高いため、中国のファンゲームの多くがこのエンジンまたはその派生版で作られています。

<AssetsEntry name="Rainbow Engine" variant="含开始页" ver="0.10.7.1"/><AssetsEntry name="Rainbow Engine" variant="含开始页" ver="0.10.6.1"/>

#### Spectrum Engine
旧称：Rainbow Engine Mod。Rainbow Engineに敵、仕掛け、パワーアップを追加し、不具合を修正するとともに、主な内容の大部分を英語化しています。

<AssetsEntry name="Spectrum Engine" variant="Ful MFA" /><AssetsEntry name="Spectrum Engine" variant="Level only MFA" />

#### Super Mario Ultra Edition
2020年に公開されたClickteam Fusion 2.5+ではサブイベントとビヘイビアー内のグループ参照が可能になりました。dasasdhbaが制作したこのエンジンもゼロから作られ、その構造と機能を活用しています。厳密な当たり判定、整理されたシステム、拡張用の多くのインターフェースを備えていますが、利用にはエンジン自体への理解が必要です。原作の再現よりも、制作・開発・プレイの快適さを目指しており、2021年以降の中国のファンゲームにも使われています。

<AssetsEntry name="Super Mario Ultra Edition" variant="Full" /><AssetsEntry name="Super Mario Ultra Edition" variant="Mod" />

#### Factory Engine
DET Factoryのファンゲーム<a href="https://download.marioforever.net/mf-games.html?design=next&id=mf%3A%3AMario+Forever+Irrational+Travel%3A%3ADET+Factory">Mario Forever Irrational Travel</a>に使用されたエンジンです。Rainbow Engineを基に多くの最適化が施されています。

<AssetsEntry name="Factory Engine" />

#### その他のエンジン
DunamiのMario Forever Engine、dasasdhbaのSuper Mario Ultra Engine、MarioX7のGeography Engine Ultimateなどがありますが、一般的にはあまり使われていません。

<a class="md-button" target="_blank" href="https://file.marioforever.net/mario-forever/engines">その他のMario Foreverエンジンを見る</a>

## Godot Engine
Godotは2D・3Dゲームを制作できるオープンソースのゲームエンジンです。ノードを基にゲームを構築し、C++、C#、GDScriptなど複数のプログラミング言語に対応します。

<a class="md-button" target="_blank" href="https://godotengine.org/">Godot Engine公式サイト</a>

強力な開発環境ですが、エンジン、プログラミング、Mario Foreverのゲームやテンプレートに関する幅広い理解が必要となる場合があり、学習難度は比較的高めです。

Godotの普及に伴い、コミュニティでもGodot向けのゲームテンプレートが作られています。現在最も広く使われているのはMeteo DreamのGodot 4用Thunder Engineです。そのほか、ChloePrimeのMario Forever Mole Editorもあります。

<AssetsEntry name="Thunder Engine" /><AssetsEntry name="Mario Forever Mole Editor" />
