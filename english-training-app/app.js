// app.js
// 画面の操作、問題追加、テスト、履歴表示など、アプリ全体の動きを担当します。

let appData = loadData();
let quizQuestions = [];
let currentQuizIndex = 0;

const tabs = document.querySelectorAll(".tab-button");
const panels = document.querySelectorAll(".panel");

const partForm = document.getElementById("partForm");
const partLevel = document.getElementById("partLevel");
const partName = document.getElementById("partName");
const questionForm = document.getElementById("questionForm");
const questionLevel = document.getElementById("questionLevel");
const questionPart = document.getElementById("questionPart");
const japaneseText = document.getElementById("japaneseText");
const englishText = document.getElementById("englishText");
const addMessage = document.getElementById("addMessage");

const rangeMode = document.getElementById("rangeMode");
const levelChoices = document.getElementById("levelChoices");
const partChoices = document.getElementById("partChoices");
const mistakeTypeBox = document.getElementById("mistakeTypeBox");
const startTestButton = document.getElementById("startTestButton");
const quizBox = document.getElementById("quizBox");
const quizCount = document.getElementById("quizCount");
const quizLevelPart = document.getElementById("quizLevelPart");
const quizJapanese = document.getElementById("quizJapanese");
const quizEnglish = document.getElementById("quizEnglish");
const showAnswerButton = document.getElementById("showAnswerButton");
const answerBox = document.getElementById("answerBox");
const testMessage = document.getElementById("testMessage");

const summaryCards = document.getElementById("summaryCards");
const historyList = document.getElementById("historyList");
const exportButton = document.getElementById("exportButton");
const importText = document.getElementById("importText");
const importButton = document.getElementById("importButton");
const clearButton = document.getElementById("clearButton");
const dataMessage = document.getElementById("dataMessage");

// タブを押したときに、対応する画面だけを表示します。
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;

    tabs.forEach((button) => button.classList.toggle("is-active", button === tab));
    panels.forEach((panel) => panel.classList.toggle("is-active", panel.id === "tab-" + target));

    if (target === "history") {
      renderHistory();
    }
  });
});

// Part追加フォームの送信処理です。
partForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = partName.value.trim();
  const level = partLevel.value;

  if (!name) {
    showMessage(addMessage, "Part名を入力してください。");
    return;
  }

  appData.parts.push({
    id: createId("part"),
    level,
    name
  });

  saveAndRefresh();
  partName.value = "";
  showMessage(addMessage, "Partを追加しました。");
});

// 問題追加フォームの送信処理です。
questionForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const level = questionLevel.value;
  const partId = questionPart.value;
  const japanese = japaneseText.value.trim();
  const english = englishText.value.trim();

  if (!partId) {
    showMessage(addMessage, "先にPartを追加してください。");
    return;
  }

  if (!japanese || !english) {
    showMessage(addMessage, "日本語文と英文を両方入力してください。");
    return;
  }

  appData.questions.push({
    id: createId("question"),
    level,
    partId,
    japanese,
    english,
    lastResult: "",
    correctCount: 0,
    totalCount: 0,
    createdAt: new Date().toISOString()
  });

  saveAndRefresh();
  japaneseText.value = "";
  englishText.value = "";
  showMessage(addMessage, "問題を追加しました。");
});

// Levelを変えたら、そのLevelに属するPartだけを選べるようにします。
questionLevel.addEventListener("change", renderPartSelect);

// 出題範囲の選び方を切り替えます。
rangeMode.addEventListener("change", () => {
  const isLevelMode = rangeMode.value === "level";
  levelChoices.classList.toggle("is-hidden", !isLevelMode);
  partChoices.classList.toggle("is-hidden", isLevelMode);
});

// 「間違えた問題だけ」を選んだ時だけ、✕のみ / ✕と△のみ を表示します。
document.querySelectorAll("input[name='mistakeMode']").forEach((input) => {
  input.addEventListener("change", () => {
    mistakeTypeBox.classList.toggle("is-hidden", getRadioValue("mistakeMode") !== "mistakes");
  });
});

startTestButton.addEventListener("click", startQuiz);
showAnswerButton.addEventListener("click", () => {
  answerBox.classList.remove("is-hidden");
});

// 〇△✕を押したときの記録処理です。
document.querySelectorAll(".result").forEach((button) => {
  button.addEventListener("click", () => {
    recordAnswer(button.dataset.result);
  });
});

exportButton.addEventListener("click", () => {
  importText.value = exportData(appData);
  showMessage(dataMessage, "下の欄にエクスポート用データを表示しました。");
});

importButton.addEventListener("click", () => {
  try {
    appData = parseImportedData(importText.value);
    saveAndRefresh();
    renderHistory();
    showMessage(dataMessage, "データをインポートしました。");
  } catch (error) {
    showMessage(dataMessage, "インポートに失敗しました。JSONの内容を確認してください。");
  }
});

clearButton.addEventListener("click", () => {
  const confirmed = confirm("すべてのPart・問題・履歴を削除します。よろしいですか？");

  if (!confirmed) {
    return;
  }

  appData = {
    parts: [],
    questions: [],
    history: []
  };

  saveAndRefresh();
  renderHistory();
  showMessage(dataMessage, "すべての学習データを削除しました。");
});

// 変更を保存し、画面の選択肢を最新にします。
function saveAndRefresh() {
  saveData(appData);
  renderPartSelect();
  renderRangeChoices();
}

// 問題追加フォームのPart選択肢を作ります。
function renderPartSelect() {
  const selectedLevel = questionLevel.value;
  const parts = appData.parts.filter((part) => part.level === selectedLevel);

  questionPart.innerHTML = "";

  if (parts.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "このLevelにはPartがありません";
    questionPart.appendChild(option);
    return;
  }

  parts.forEach((part) => {
    const option = document.createElement("option");
    option.value = part.id;
    option.textContent = part.name;
    questionPart.appendChild(option);
  });
}

// テスト開始画面のLevel・Part選択肢を作ります。
function renderRangeChoices() {
  levelChoices.innerHTML = "";
  partChoices.innerHTML = "";

  ["1", "2", "3"].forEach((level) => {
    levelChoices.appendChild(createCheckbox("levels", level, "Level " + level));
  });

  if (appData.parts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "message";
    empty.textContent = "まだPartがありません。";
    partChoices.appendChild(empty);
    return;
  }

  appData.parts.forEach((part) => {
    const label = "Level " + part.level + " / " + part.name;
    partChoices.appendChild(createCheckbox("parts", part.id, label));
  });
}

// チェックボックス付きラベルを作る小さな部品です。
function createCheckbox(name, value, text) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const span = document.createElement("span");

  input.type = "checkbox";
  input.name = name;
  input.value = value;
  input.checked = name === "levels";
  span.textContent = text;

  label.appendChild(input);
  label.appendChild(span);
  return label;
}

// 選ばれた条件から、今回出題する問題リストを作ります。
function startQuiz() {
  const selectedQuestions = getQuestionsByRange();
  const mistakeMode = getRadioValue("mistakeMode");
  const mistakeType = getRadioValue("mistakeType");
  const orderMode = getRadioValue("orderMode");

  quizQuestions = selectedQuestions.filter((question) => {
    if (mistakeMode === "all") {
      return true;
    }

    if (mistakeType === "bad") {
      return question.lastResult === "bad";
    }

    return question.lastResult === "bad" || question.lastResult === "think";
  });

  if (orderMode === "random") {
    quizQuestions = shuffleArray(quizQuestions);
  }

  currentQuizIndex = 0;

  if (quizQuestions.length === 0) {
    quizBox.classList.add("is-hidden");
    showMessage(testMessage, "条件に合う問題がありません。");
    return;
  }

  testMessage.textContent = "";
  quizBox.classList.remove("is-hidden");
  showCurrentQuestion();
}

// Level指定またはPart指定に合う問題を取得します。
function getQuestionsByRange() {
  if (rangeMode.value === "level") {
    const selectedLevels = getCheckedValues("levels");
    return appData.questions.filter((question) => selectedLevels.includes(question.level));
  }

  const selectedParts = getCheckedValues("parts");
  return appData.questions.filter((question) => selectedParts.includes(question.partId));
}

// 現在の問題を画面に表示します。
function showCurrentQuestion() {
  const question = quizQuestions[currentQuizIndex];
  const part = appData.parts.find((item) => item.id === question.partId);

  quizCount.textContent = (currentQuizIndex + 1) + " / " + quizQuestions.length;
  quizLevelPart.textContent = "Level " + question.level + " / " + (part ? part.name : "Partなし");
  quizJapanese.textContent = question.japanese;
  quizEnglish.textContent = question.english;
  answerBox.classList.add("is-hidden");
}

// 回答結果を問題と履歴に記録します。
function recordAnswer(result) {
  const question = quizQuestions[currentQuizIndex];
  const originalQuestion = appData.questions.find((item) => item.id === question.id);

  if (!originalQuestion) {
    return;
  }

  originalQuestion.lastResult = result;
  originalQuestion.totalCount += 1;

  if (result === "ok") {
    originalQuestion.correctCount += 1;
  }

  appData.history.unshift({
    id: createId("history"),
    questionId: originalQuestion.id,
    level: originalQuestion.level,
    partId: originalQuestion.partId,
    japanese: originalQuestion.japanese,
    english: originalQuestion.english,
    result,
    answeredAt: new Date().toISOString()
  });

  // 履歴が増えすぎないよう、最新100件だけ残します。
  appData.history = appData.history.slice(0, 100);
  saveData(appData);

  currentQuizIndex += 1;

  if (currentQuizIndex >= quizQuestions.length) {
    quizBox.classList.add("is-hidden");
    showMessage(testMessage, "テスト終了です。履歴に結果を保存しました。");
    return;
  }

  showCurrentQuestion();
}

// 正解率と履歴一覧を表示します。
function renderHistory() {
  const total = appData.history.length;
  const okCount = appData.history.filter((item) => item.result === "ok").length;
  const thinkCount = appData.history.filter((item) => item.result === "think").length;
  const rate = total === 0 ? 0 : Math.round((okCount / total) * 100);

  summaryCards.innerHTML = "";
  summaryCards.appendChild(createSummaryCard(rate + "%", "正解率"));
  summaryCards.appendChild(createSummaryCard(String(total), "回答数"));
  summaryCards.appendChild(createSummaryCard(String(thinkCount), "△の数"));

  historyList.innerHTML = "";

  if (appData.history.length === 0) {
    historyList.innerHTML = '<p class="message">まだ履歴がありません。</p>';
    return;
  }

  appData.history.slice(0, 30).forEach((item) => {
    const part = appData.parts.find((partItem) => partItem.id === item.partId);
    const article = document.createElement("article");
    const resultLabel = resultToLabel(item.result);

    article.className = "history-item";
    article.innerHTML =
      "<p><strong>" + resultLabel + "</strong> " + escapeHtml(item.japanese) + "</p>" +
      "<p>" + escapeHtml(item.english) + "</p>" +
      "<small>Level " + item.level + " / " + escapeHtml(part ? part.name : "Partなし") + " / " + formatDate(item.answeredAt) + "</small>";

    historyList.appendChild(article);
  });
}

function createSummaryCard(value, label) {
  const card = document.createElement("div");
  card.className = "summary-card";
  card.innerHTML = "<strong>" + value + "</strong><span>" + label + "</span>";
  return card;
}

function getCheckedValues(name) {
  return Array.from(document.querySelectorAll("input[name='" + name + "']:checked")).map((input) => input.value);
}

function getRadioValue(name) {
  const checked = document.querySelector("input[name='" + name + "']:checked");
  return checked ? checked.value : "";
}

function shuffleArray(array) {
  const copied = [...array];

  for (let index = copied.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const temporary = copied[index];
    copied[index] = copied[randomIndex];
    copied[randomIndex] = temporary;
  }

  return copied;
}

function resultToLabel(result) {
  if (result === "ok") {
    return "〇";
  }

  if (result === "think") {
    return "△";
  }

  return "✕";
}

function formatDate(isoText) {
  return new Date(isoText).toLocaleString("ja-JP", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// innerHTMLにユーザー入力を入れる前に、HTMLとして解釈されない形へ変換します。
function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showMessage(element, text) {
  element.textContent = text;
}

renderPartSelect();
renderRangeChoices();
renderHistory();

// 対応しているブラウザでは、オフライン用のサービスワーカーを登録します。
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch((error) => {
    console.warn("サービスワーカー登録に失敗しました", error);
  });
}
