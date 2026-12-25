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

Mario Foreverには、一般にMario Workerと呼ばれる公式・非公式のレベルエディターが複数あります。

<p v-if="lastUpdate" class="last-update" style="font-weight: bold;">最終更新：{{ lastUpdate }}</p>

## 原作Mario Workerのダウンロード
Mario Worker（旧称Mario Forever Editor）は、Buziol Games（Softendo）が開発したMario Forever用レベルエディターです。オリジナルのレベルの制作、編集、投稿、ダウンロード、プレイができます。大きく異なる2つの系統、Mario Worker 1.0と1.1が存在し、後者は中国のコミュニティではMario Worker 4.xと総称されることがあります。

<SoftendoEntry name="Mario Worker 1.0" download="portable" /><SoftendoEntry name="Mario Worker 1.1" ver="2011" download="portable" />

Mario Worker 1.0は2004年に公開され、Multimedia Fusion 1.5で制作されました。作者が意図せず公開したソースコードは、現在のファンゲームの多くの源流となりました。機能はしますが完成度は低く、不具合もあります。後のMario Worker Remakeはこのソースコードを基にしており、現在最も人気のある派生版の一つです。コミュニティでは2012年頃まで1.0の存在はほとんど知られていませんでした。

Mario Worker 1.1は別途作り直された系統です。最初のビルドはGame Maker 6を使い、2006年にMario Forever 4.0付属のエディターとして登場しました。1.0と異なり、物理挙動、仕組み、グラフィックが原作や1.0と大きく異なるため、プレイヤーにはなじみにくいものでした。初期版には多数の不具合があり、Windows Vista以降では修正なしに正常動作しません。2008年にはGame Maker 7に更新し、いくつかの問題を修正した版がMario Forever 4.1に付属しました。中国のコミュニティでは付属先にちなみ、これらをそれぞれMario Worker 4.0、4.1と呼んでいます。2009年にはSoftendoに改名したBuziolが1.1の単独インストーラーを公開し、Mario Forever 4.4と時期が近いことから非公式にMario Worker 4.4と呼ばれました。この最終版はBroshomeからSoftendoへの名称変更を除けば4.1とほぼ同じです。

## Mario Worker Remakeのダウンロード
TheMarioVariableがMario Worker 1.0を全面的に作り直したレベルエディターです。

<AssetsEntry name="Mario Worker Remake" />

オブジェクト、敵、背景、音楽、自動スクロール、背景のグラデーション編集など、多くの機能が追加されています。当初はMario Forever Remakeと一緒に配布されていましたが、v3.0以降は単独で公開されています。

## Super Mario Worker Projectのダウンロード
Super Mario Worker ProjectはINNOVATION LEAPがGame Maker 8を使って開発した、Mario Worker 1.1ベースのエディターです。

<SmwpEntry :images="imagesSmwp" lan="en" />

元の物理挙動とレベル形式を維持しつつ、新しい要素を追加し、不具合を修正しています。標準では.smwl形式で保存し、旧バージョンのSuper Mario Worker ProjectやMario Worker 1.1の.mfl作品を読み込めますが、.mfl形式で保存することはできません。

v1.7.13-beta1以降は改良版の[Game Maker 8.2](https://gm82.cherry-treehouse.com/)を使用し、オープンソースとして公開されています。

## Mario Worker: Community Editionのダウンロード
Meteo DreamがGodot 4用のThunder Engineを基に開発したMario Foreverのレベルエディターです。現在はプロトタイプ段階です。

<AssetsEntry name="Mario Worker: Community Edition" variant="Windows" /><AssetsEntry name="Mario Worker: Community Edition" variant="Linux" />

## その他のMario Worker派生版
### Mario Worker 2
Rubis et CieがGameMaker Studio 1で開発した、Mario Worker 1.1に似たエディターです。1.1やその他の派生版との互換性はありません。

<AssetsEntry name="Mario Worker 2" variant="v2.2" />

### Mario Constructor Master
Rubis et CieとTheMarioVariableがC++で開発したMario Worker 2の後継作です。オープンソースで公開されています。

<AssetsEntry name="Mario Constructor Master" variant="Portable" ver="v2.4" />

### Mario Worker Android
Alexandro GamesがMario Worker 1.0を基に開発したエディターです。他の1.0系エディターとは互換性がありません。

<AssetsEntry name="Mario Worker Android" variant="v1.5" />

### Mario Constructor Forever
glider521alがGameMaker 7で制作したMario Forever風のエディターです。物理挙動は原作やMario Worker 1.1と異なります。

<AssetsEntry name="Mario Constructor Forever" />

## よくある質問
**Q: Mario Workerの作品はどこからダウンロードできますか？**  
**A**: 現在、[Mario Worker 1.1・Super Mario Worker Projectのカタログ](mw-levels.html)と[Mario Worker Remakeのカタログ](mwr-levels.html)を運営しています。後者には[Mario Worker Database](https://marioworkerdatabase.altervista.org/)と他のコミュニティからの作品が含まれます。データベースの作品の大部分は追加済みですが、**他の入手先の作品には未収録のものがあり、カタログは完成していません**。その他の派生版の作品は現在掲載していませんが、YouTube、Discordサーバー、Mario Foreverのフォーラムなどで探せます。

**Q: Mario Worker RemakeはMario Worker 1.0の作品を読み込めますか？**  
**A**: 一部が原作を基にしていても、派生版どうしは一般に互換性がありません。主な例外は、Mario Worker 1.1の作品を読み込めるSuper Mario Worker Projectです。原則として、作品の制作に使われたバージョンで遊ぶことをお勧めします。

## Mario Workerのファイル形式一覧
- `mfs` — Mario Worker 1.0（レベル）、Mario Worker 1.1（シナリオ）、Super Mario Worker Project v0.x（シナリオ）、Mario Worker Remake v1.2〜v2.1.0.5（レベル）
- `mfl` — Mario Worker 1.1（レベル）、Super Mario Worker Project v0.x（レベル）
- `mfes` — Mario Worker Remake v2.5（レベル）
- `mfel` — Mario Worker Remake v3.0（レベル）
- `mfsc` — Mario Worker Remake v2.5+（シナリオ）
- `mfem` — Mario Worker Remake v2.5+（マップ）
- `smwl` — Super Mario Worker Project v1.x（レベル）
- `smws` — Super Mario Worker Project v1.x（シナリオ）
- `smwp` — Super Mario Worker Project v1.4以降（保護されたシナリオ）
- `scn`／`tscn` — Mario Worker: Community Edition（レベル）
- `mwl` — Mario Worker 2（レベル）
- `mws` — Mario Worker 2（シナリオ）
- `mlws` — Mario Worker Android（レベル）
- `mwws` — Mario Worker Android（シナリオ）
- `cml` — Mario Constructor Master（レベル）
- `cms` — Mario Constructor Master（シナリオ／スイート）
- `cmw` — Mario Constructor Master（マップ／ワールド）  
