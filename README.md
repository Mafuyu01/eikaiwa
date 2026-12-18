# Eikaiwa

AI とロールプレイで日常英会話を練習する、自分用の Web アプリ。iPhone の Safari で開いて「ホーム画面に追加」して使う。

- 毎回 Gemini がお題（場面）を出し、声で会話する（ブラウザの音声認識・読み上げを使用）
- 終了すると、英文の添削・自然な言い方・簡易発音チェックを表示
- 学習記録・API キーはその端末のブラウザ内（localStorage）だけに保存

## 費用

すべて無料で動く構成。Gemini API は **無料枠のみ** を使う。AI Studio / Google Cloud で支払い情報（請求先アカウント）を設定しないこと。

## 開発

```bash
npm install
npm run dev
```

`main` に push すると GitHub Actions で GitHub Pages に公開される。
