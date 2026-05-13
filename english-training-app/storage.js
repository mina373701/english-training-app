// storage.js
// ブラウザ内に学習データを保存・読み込みする処理をまとめています。
// サーバーやログインは使わず、localStorage というブラウザ標準の保存場所を使います。

const STORAGE_KEY = "starEnglishTrainerData";

// アプリで使うデータの初期形です。
// 既存データとの互換性を保つため、parts / questions / history はそのまま残しています。
const defaultData = {
  parts: [],
  questions: [],
  history: [],
  testLogs: []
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
    return normalizeData(savedData);
  } catch (error) {
    console.error("保存データの読み込みに失敗しました", error);
    return structuredClone(defaultData);
  }
}

// 古い保存データでも読み込めるように、足りない配列や値を補います。
function normalizeData(data) {
  const parts = Array.isArray(data.parts) ? data.parts : [];
  const questions = Array.isArray(data.questions) ? data.questions : [];
  const history = Array.isArray(data.history) ? data.history : [];
  const testLogs = Array.isArray(data.testLogs) ? data.testLogs : createLogsFromOldHistory(history);

  return {
    parts,
    questions: questions.map((question) => ({
      ...question,
      lastResult: question.lastResult || "",
      correctCount: Number(question.correctCount || 0),
      totalCount: Number(question.totalCount || 0)
    })),
    history,
    testLogs
  };
}

// 以前のバージョンには「1回のテスト単位」の履歴がありませんでした。
// そのため、古い回答履歴だけがある場合は、同じテストIDまたは同じ分の回答をまとめて簡易ログにします。
function createLogsFromOldHistory(history) {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }

  const groups = {};

  history.forEach((item) => {
    const answeredAt = item.answeredAt || new Date().toISOString();
    const minuteKey = answeredAt.slice(0, 16);
    const key = item.testId || minuteKey;

    if (!groups[key]) {
      groups[key] = {
        id: "migrated-" + key,
        startedAt: answeredAt,
        finishedAt: answeredAt,
        rangeLabel: "移行した過去履歴",
        orderLabel: "",
        targetLabel: "",
        total: 0,
        ok: 0,
        think: 0,
        bad: 0
      };
    }

    groups[key].total += 1;
    groups[key].finishedAt = answeredAt;

    if (item.result === "ok") {
      groups[key].ok += 1;
    } else if (item.result === "think") {
      groups[key].think += 1;
    } else {
      groups[key].bad += 1;
    }
  });

  return Object.values(groups).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt));
}

// 現在のデータをブラウザ内に保存します。
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeData(data)));
}

// エクスポート用に、読みやすいJSON文字列へ変換します。
function exportData(data) {
  return JSON.stringify(normalizeData(data), null, 2);
}

// インポートされた文字列が、アプリで使える形か簡単に確認します。
function parseImportedData(text) {
  const imported = JSON.parse(text);

  if (!Array.isArray(imported.parts) || !Array.isArray(imported.questions)) {
    throw new Error("必要なデータ形式ではありません。");
  }

  return normalizeData(imported);
}
