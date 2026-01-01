# Visual Meeting Recorder

YouTubeやGoogle Meetなどの画面と音声をキャプチャし、Google Geminiで要約してGoogleスライドに自動出力するChrome拡張機能です。

## 機能
- **定期キャプチャ**: 指定した間隔（例: 30秒ごと）に画面をキャプチャ。
- **音声文字起こし**: Web Speech APIを使用してリアルタイムに音声をテキスト化。
- **AI要約**: Gemini APIを使用して、テキストをGoogle Vids（Beamer）用のナレーション原稿として要約。
- **スライド生成**: 画像と要約（スピーカーノート）をGoogleスライドに自動追加。

## セットアップ手順

### 1. Google Apps Script (Backend) の設定

1. [Google Apps Script](https://script.google.com/) にアクセスし、新しいプロジェクトを作成します。
2. このプロジェクトの `scripts/setup_gas.gs` の内容をコピーして、GASのエディタに貼り付けます。
   - **重要**: 今回のアップデートにより、APIキーは拡張機能側から送るようになったため、GAS側での「スクリプト プロパティ」の設定は不要になりました。
3. **デプロイ**:
   - 右上の「デプロイ」 > 「新しいデプロイ」を選択。
   - 種類: 「ウェブアプリ」。
   - 説明: 任意（例: V1）。
   - 次のユーザーとして実行: **自分 (Me)**。
   - アクセスできるユーザー: **全員 (Anyone)**。
   - 「デプロイ」をクリックし、生成された **ウェブアプリ URL** をコピーします。

### 2. Chrome拡張機能 (Frontend) の導入

(変更なし)

### 3. 初期設定と使用方法

1. 拡張機能アイコンをクリックすると、**サイドパネル**が開きます。
2. **GAS Web App URL**: 手順1でコピーしたURLを入力。
3. **Gemini API Key**: [Google AI Studio](https://aistudio.google.com/app/apikey) で取得したAPIキーを入力。
4. **Target Slide ID**: 出力先のGoogleスライドのIDを入力します。
   - URLが `https://docs.google.com/presentation/d/abc123xyz.../edit` の場合、`abc123xyz...` の部分です。
4. 「Save Settings」をクリックして保存します。
5. **使用開始**:
   - YouTube動画などを開き、サイドパネルの「Start Recording」をクリック。
   - マイクへのアクセス許可を求められた場合は許可してください。
   - ブラウザの別タブで作業していても、そのタブがアクティブでキャプチャ対象であれば記録され続けます。
   - 終了時は「Stop Recording」をクリック。

## 注意事項
- 音声認識にはマイクを使用します。システム音（PCの音）を拾うには、物理的にスピーカーから音を出すか、仮想オーディオデバイス（BlackHoleやVB-Cableなど）を使用する必要があります。
- 画面キャプチャは `activeTab` 権限を使用しています。キャプチャ中はそのタブを表示しておくか、バックグラウンドでも動作しますが、`captureVisibleTab` は「現在アクティブなウィンドウの可視領域」を撮るため、最小化していると真っ暗になる場合があります。

## 開発者向け
- `npm run watch`: 変更を監視して自動ビルド。
