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

<p v-if="lastUpdateEn" class="last-update" style="font-weight: bold;">最終更新：{{ lastUpdateEn }}</p>

## Mario Forever: Community Editionのダウンロード
**おすすめ**。比較的新しいパソコンに適しており、コントローラーと高フレームレートに対応しています。プレイ体験を調整する機能に加え、キャラクターのスキン変更やルイージでのプレイも可能です。

非公式のAndroid移植版もあります。

<MfGamesEntry name="Mario Forever: Community Edition" /><MfGamesEntry name="Mario Forever: Community Edition Android" />

## Mario Forever Remakeのダウンロード
ほとんどのWindowsパソコンに適しています。新しいパソコンの一部では原作より快適に動作し、ファンが制作したワールドも追加されています。ヨーロッパ版（PAL）と中国版の2系統があります。

<MfGamesEntry name="Mario Forever Remake (PAL)" /><MfGamesEntry name="Mario Forever Remake" /><MfGamesEntry name="Mario Forever Advance Remake" />

## 原作Mario Foreverのダウンロード
オリジナルの体験を求める方向けです。バージョン4.4以前は標準レンダリングモードで50 FPSで動作するため、Windows 7以降では快適に動作しない場合があります。5.0以降は全般的に評価が低いため、興味がある場合にお試しください。

変更履歴は[Wiki](https://en.wiki.marioforever.net/wiki/Mario_Forever)で確認できます。
<OriginalMfTable lan="ja" />
<div class="foot-note" style="font-size:12px">

1. v1.16.1は素材をWindowsディレクトリにインストールするため、ポータブル版はありません。v7.02_30にはインストーラーがありません。
2. v3.50／v3.51は区別のために付けた番号で、いずれもv3.5の異なるビルドです。v3.50のインストーラーは中国で再パッケージされたものです。この版にはWorld 4-2で進行できなくなる不具合があり、v3.51で修正されました。
3. v5.011／v5.013はv5.01と同一で、v5.08bはv5.08と同一です。v4.15／v5.9／v5.9sにはそれぞれタイムスタンプの異なる2つのインストーラーがありますが、インストールされるファイルは同一です。
4. v5.9s／v5.9t／v5.9rは区別のために付けた番号で、v5.9の異なるビルドです。v5.9rのrはridiculous（動作しないことから付いた呼称）を意味します。実行ファイルのタイムスタンプは2013-01-18ですが、インストーラーは[2014-06-26に公開されたとみられます](https://archive.marioforever.net/post/3258680750.html)。
5. v6.0以降の公式番号は分かりにくいため、区別用にv6.0、v6.01、v6.1、v6.11と表記しています。これらはすべて「v6.0 Beta」の異なるビルドです。
6. v6.1／v6.11のファイルはSoftendoが公開したSuper Mario Forever 2016 Packに由来します。v6.1には2017年に再パッケージされたインストーラーもあります。
7. v6.000027（2018）は「Mario Forever 6.00 Fixed Version」とも呼ばれますが、Softendoがv7.02の後に公開した理由は不明です。
8. v7.02eのインストーラーの元の名前は`super-mario-forever-v702e.exe`です。インストール後には最終更新日が2019-01-28の`MarioForever 7.02 Beta.exe`が含まれますが、これは「Softendo Games Steam」というウィンドウを開くランチャーであり、ゲーム本体ではありません。v7.02eのゲーム本体はv7.02_31 Betaと同一です。
9. Advance v4.4（2011）の公開日は、ゲームの実行ファイルの更新日を示します。
10. ポータブル版ではアイコン、URLショートカット、アンインストーラー、アドウェアをすべて除去しています。
</div>

### スクリーンショット
<NxGallery :images="imagesOriginal" alt="Mario Forever" :max-height="480" :autoplay="3000" />

## 原作Mario ForeverのMOD版
原作をベースにしたMOD版がいくつか知られています。

<MfGamesEntry name="Mario Forever v1.16.1 Mod" /><MfGamesEntry name="Mario Forever v4.4 Fixed Speedrun Edition" />

## New Super Mario Foreverのダウンロード
New Super Mario Forever（一般にNew Super Mario Forever 2012とも呼ばれます）は、Softendoが開発し2012年に公開したマリオのファンゲームです。Mario Foreverの公式続編にあたり、原作と大きく異なるグラフィックや、新たな敵、パワーアップ、ワールドを収録しています。おすすめは**2013-03-04**公開版です。

不快感を与える要素や不具合の一部を取り除き、さまざまな調整を加えたMOD版もあります。

<SoftendoEntry name="New Super Mario Forever" ver="2013-03-04" download="portable" /><MfGamesEntry name="New Super Mario Forever 2012: Slightly-Fixed Plus Edition" />

## よくある質問
**Q: Mario Foreverは安全ですか？ウイルスが含まれると聞きました。**  
**A**:「マルウェアだらけのゲーム」という噂がありますが、実際はもう少し複雑です。ゲーム本体には従来型のウイルスは**含まれていません**。一部のバージョンのインストーラーにはInternet Explorer用広告アドオン「Mario Forever Toolbar」が同梱されています。これは迷惑なアドウェアですが、ウイルスとは分類されません。  
一方、研究者が指摘した実際のセキュリティ上の問題もあります。[Cyble](https://cyble.com/blog/trojanized-super-mario-game-installer-spreads-supremebot-malware/)によると、*super-mario-forever-v702e*の特定のインストーラーが改ざんされ、XMRマイナー、SupremeBotのマイニングクライアント、オープンソースのUmbral情報窃取ソフトが組み込まれていました。これが「ウイルス入り」という噂の一因と考えられます。  
**重要**：当サイトで提供するバージョンには、Cybleが特定したこれらの悪意あるプログラムは含まれていません。公開しているインストーラーは確認済みで、安全と判断されています。一部には「Mario Forever Toolbar」が同梱されていますが、セットアップ時にインストールしない選択ができます。  
また、一部のバージョンには`mariocoins.com`や`broshome.com`へのリンクが含まれています。これらのドメインは元の所有者の管理下になく、無関係な第三者に取得されています。信頼できない、または危険な内容へ転送される可能性があります。ゲーム内の「Get Secrets」「Get Coins」などや、インストーラーが作成するURLショートカットから開ける場合がありますが、**これらのリンクは開かないことを強くお勧めします**。  
不安を軽減するため、ツールバーを同梱せず、URLショートカットや不要な内容を除去したポータブル版も提供しています。Mario Forever RemakeやMario Forever: Community Editionなど、マルウェアのないファン制作の再現版を選ぶこともできます。
