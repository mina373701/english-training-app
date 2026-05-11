// storage.js
// このファイルでは、ブラウザ内に学習データを保存・読み込みする処理だけを担当します。
// サーバーやログインは使わず、localStorage というブラウザ標準の保存場所を使います。

const STORAGE_KEY = "starEnglishTrainerData";

// アプリで使うデータの初期形です。
// 本や教材の例文は入れず、ユーザーが自分で追加する前提にしています。
const defaultData = {
  parts: [],
  questions: [],
  history: []
};

// なるべく重複しないIDを作ります。
function createId(prefix) {
  return prefix + "-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

// 保存されているJSON文字列を、JavaScriptのデータに戻します。
function loadData() {
  const savedText = localStorage.getItem(STORAGE_KEY);

  if (!savedText) {
    return structuredClone(defaultData);
  }

  try {
    const savedData = JSON.parse(savedText);

    // 古いデータや壊れたデータでも最低限動くよう、足りない配列を補います。
    return {
      parts: Array.isArray(savedData.parts) ? savedData.parts : [],
      questions: Array.isArray(savedData.questions) ? savedData.questions : [],
      history: Array.isArray(savedData.history) ? savedData.history : []
    };
  } catch (error) {
    console.error("保存データの読み込みに失敗しました", error);
    return structuredClone(defaultData);
  }
}

// 現在のデータをブラウザ内に保存します。
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// エクスポート用に、読みやすいJSON文字列へ変換します。
function exportData(data) {
  return JSON.stringify(data, null, 2);
}

// インポートされた文字列が、アプリで使える形か簡単に確認します。
function parseImportedData(text) {
  const imported = JSON.parse(text);

  if (!Array.isArray(imported.parts) || !Array.isArray(imported.questions) || !Array.isArray(imported.history)) {
    throw new Error("必要なデータ形式ではありません。");
  }

  return {
    parts: imported.parts,
    questions: imported.questions,
    history: imported.history
  };
}
