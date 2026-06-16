// app.js
// 画面の操作、問題追加、編集・削除、テスト、学習ログ表示を担当します。

let appData = loadData();
let quizQuestions = [];
let currentQuizIndex = 0;
let currentTestLog = null;
let bulkImportDraft = [];

const tabs = document.querySelectorAll(".tab-button");
const panels = document.querySelectorAll(".panel");
const appHeader = document.querySelector(".app-header");
const tabNav = document.querySelector(".tabs");

const partForm = document.getElementById("partForm");
const partLevel = document.getElementById("partLevel");
const partName = document.getElementById("partName");
const questionForm = document.getElementById("questionForm");
const questionLevel = document.getElementById("questionLevel");
const questionPart = document.getElementById("questionPart");
const japaneseText = document.getElementById("japaneseText");
const englishText = document.getElementById("englishText");
const addMessage = document.getElementById("addMessage");
const bulkImportText = document.getElementById("bulkImportText");
const previewBulkButton = document.getElementById("previewBulkButton");
const clearBulkButton = document.getElementById("clearBulkButton");
const bulkImportResult = document.getElementById("bulkImportResult");
const commitBulkButton = document.getElementById("commitBulkButton");
const partList = document.getElementById("partList");
const questionList = document.getElementById("questionList");

const testSetup = document.getElementById("testSetup");
const rangeMode = document.getElementById("rangeMode");
const levelChoices = document.getElementById("levelChoices");
const partChoices = document.getElementById("partChoices");
const startTestButton = document.getElementById("startTestButton");
const quizBox = document.getElementById("quizBox");
const quizFinishedBox = document.getElementById("quizFinishedBox");
const finishSummary = document.getElementById("finishSummary");
const backToSetupButton = document.getElementById("backToSetupButton");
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
    exitQuizMode();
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
    pattern: "",
    tags: [],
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

previewBulkButton.addEventListener("click", previewBulkImport);
clearBulkButton.addEventListener("click", () => {
  bulkImportText.value = "";
  bulkImportDraft = [];
  bulkImportResult.innerHTML = "";
  commitBulkButton.classList.add("is-hidden");
});
commitBulkButton.addEventListener("click", commitBulkImport);

// 出題範囲の選び方を切り替えます。
rangeMode.addEventListener("change", () => {
  const isLevelMode = rangeMode.value === "level";
  levelChoices.classList.toggle("is-hidden", !isLevelMode);
  partChoices.classList.toggle("is-hidden", isLevelMode);
});

startTestButton.addEventListener("click", startQuiz);
backToSetupButton.addEventListener("click", exitQuizMode);
showAnswerButton.addEventListener("click", () => {
  answerBox.classList.remove("is-hidden");
});

// 〇△✕を押したときの記録処理です。
document.querySelectorAll(".result").forEach((button) => {
  button.addEventListener("click", () => {
    recordAnswer(button.dataset.result);
  });
});

// Part一覧の編集・削除ボタンをまとめて受け取ります。
partList.addEventListener("click", (event) => {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  if (button.dataset.action === "save-part") {
    updatePart(button.dataset.id);
  }

  if (button.dataset.action === "delete-part") {
    deletePart(button.dataset.id);
  }
});

// 問題一覧の編集・削除ボタンをまとめて受け取ります。
questionList.addEventListener("click", (event) => {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  if (button.dataset.action === "save-question") {
    updateQuestion(button.dataset.id);
  }

  if (button.dataset.action === "edit-question") {
    renderQuestionList(button.dataset.id);
  }

  if (button.dataset.action === "cancel-question") {
    renderQuestionList();
  }

  if (button.dataset.action === "delete-question") {
    deleteQuestion(button.dataset.id);
  }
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
    history: [],
    testLogs: []
  };

  saveAndRefresh();
  renderHistory();
  showMessage(dataMessage, "すべての学習データを削除しました。");
});

// 変更を保存し、画面の選択肢と管理一覧を最新にします。
function saveAndRefresh() {
  saveData(appData);
  renderPartSelect();
  renderRangeChoices();
  renderPartList();
  renderQuestionList();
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

// 貼り付けられた「level|part|japanese|english」形式を確認し、保存前のプレビューを作ります。
function previewBulkImport() {
  const result = parseBulkImportText(bulkImportText.value);
  bulkImportDraft = result.items.filter((item) => !item.isDuplicate);
  renderBulkImportPreview(result);
}

function parseBulkImportText(text) {
  const lines = text.split(/\r?\n/).map((raw, index) => ({
    lineNumber: index + 1,
    raw
  }));
  const nonEmptyLines = lines.filter((line) => line.raw.trim() !== "");
  const errors = [];
  const items = [];

  if (nonEmptyLines.length === 0) {
    return {
      errors: [{ lineNumber: 1, message: "インポートするテキストが空です。" }],
      items
    };
  }

  const headerColumns = nonEmptyLines[0].raw.split("|").map((column) => column.trim().toLowerCase());
  const expectedHeader = ["level", "part", "japanese", "english"];

  if (headerColumns.length !== 4 || expectedHeader.some((name, index) => headerColumns[index] !== name)) {
    errors.push({
      lineNumber: nonEmptyLines[0].lineNumber,
      message: "1行目は level|part|japanese|english にしてください。"
    });
  }

  const existingKeys = new Set(appData.questions.map((question) => makeQuestionKey(question.japanese, question.english)));
  const importedKeys = new Set();

  nonEmptyLines.slice(1).forEach((line) => {
    const columns = line.raw.split("|").map((column) => column.trim());

    if (columns.length !== 4) {
      errors.push({
        lineNumber: line.lineNumber,
        message: "区切り文字 | で4項目に分けてください。"
      });
      return;
    }

    const [level, part, japanese, english] = columns;

    if (!["1", "2", "3"].includes(level)) {
      errors.push({
        lineNumber: line.lineNumber,
        message: "level は 1、2、3 のどれかにしてください。"
      });
      return;
    }

    if (!part || !japanese || !english) {
      errors.push({
        lineNumber: line.lineNumber,
        message: "level, part, japanese, english はすべて必須です。"
      });
      return;
    }

    const key = makeQuestionKey(japanese, english);
    const isExistingDuplicate = existingKeys.has(key);
    const isImportDuplicate = importedKeys.has(key);

    items.push({
      lineNumber: line.lineNumber,
      level,
      part,
      japanese,
      english,
      isDuplicate: isExistingDuplicate || isImportDuplicate,
      duplicateReason: isExistingDuplicate ? "追加済み" : isImportDuplicate ? "貼り付け内で重複" : ""
    });

    importedKeys.add(key);
  });

  if (nonEmptyLines.length === 1 && errors.length === 0) {
    errors.push({
      lineNumber: nonEmptyLines[0].lineNumber,
      message: "ヘッダーの下に問題を1行以上追加してください。"
    });
  }

  return { errors, items };
}

function renderBulkImportPreview(result) {
  const addCount = result.items.filter((item) => !item.isDuplicate).length;
  const duplicateCount = result.items.filter((item) => item.isDuplicate).length;

  commitBulkButton.classList.toggle("is-hidden", result.errors.length > 0 || addCount === 0);

  if (result.errors.length > 0) {
    bulkImportResult.innerHTML =
      '<div class="bulk-status error">保存できません。エラー行を直してください。</div>' +
      '<ul class="error-list">' +
      result.errors.map((error) => '<li>' + error.lineNumber + "行目: " + escapeHtml(error.message) + "</li>").join("") +
      "</ul>";
    return;
  }

  if (result.items.length === 0) {
    bulkImportResult.innerHTML = '<div class="bulk-status">追加できる問題がありません。</div>';
    return;
  }

  bulkImportResult.innerHTML =
    '<div class="bulk-status">追加予定: <strong>' + addCount + '</strong> 件 / 重複候補: <strong>' + duplicateCount + "</strong> 件</div>" +
    '<div class="bulk-preview-list">' +
    result.items.map((item) => renderBulkPreviewItem(item)).join("") +
    "</div>";
}

function renderBulkPreviewItem(item) {
  const duplicateText = item.isDuplicate ? '<span class="duplicate-badge">' + escapeHtml(item.duplicateReason) + "・追加しません</span>" : "";

  return '<article class="bulk-preview-item' + (item.isDuplicate ? " is-duplicate" : "") + '">' +
    '<div class="manager-meta">' + item.lineNumber + "行目 / Level " + escapeHtml(item.level) + " / " + escapeHtml(item.part) + duplicateText + "</div>" +
    "<p>" + escapeHtml(item.japanese) + "</p>" +
    "<p>" + escapeHtml(item.english) + "</p>" +
    "</article>";
}

function commitBulkImport() {
  if (bulkImportDraft.length === 0) {
    showMessage(addMessage, "追加できる問題がありません。");
    return;
  }

  bulkImportDraft.forEach((item) => {
    const part = findOrCreatePart(item.level, item.part);

    appData.questions.push({
      id: createId("question"),
      level: item.level,
      partId: part.id,
      japanese: item.japanese,
      english: item.english,
      pattern: "",
      tags: [],
      lastResult: "",
      correctCount: 0,
      totalCount: 0,
      createdAt: new Date().toISOString()
    });
  });

  const addedCount = bulkImportDraft.length;
  bulkImportDraft = [];
  bulkImportText.value = "";
  bulkImportResult.innerHTML = "";
  commitBulkButton.classList.add("is-hidden");
  saveAndRefresh();
  showMessage(addMessage, addedCount + "件の問題を追加しました。");
}

function findOrCreatePart(level, name) {
  const existing = appData.parts.find((part) => part.level === level && part.name === name);

  if (existing) {
    return existing;
  }

  const created = {
    id: createId("part"),
    level,
    name
  };

  appData.parts.push(created);
  return created;
}

function makeQuestionKey(japanese, english) {
  return String(japanese).trim() + "\n" + String(english).trim();
}

// 追加済みPartの管理一覧を表示します。
function renderPartList() {
  partList.innerHTML = "";

  if (appData.parts.length === 0) {
    partList.innerHTML = '<p class="message">まだPartがありません。</p>';
    return;
  }

  appData.parts.forEach((part) => {
    const item = document.createElement("article");
    item.className = "manager-item";
    item.innerHTML =
      '<div class="manager-meta">Level ' + escapeHtml(part.level) + "</div>" +
      '<label>Part名<input type="text" data-part-name="' + escapeHtml(part.id) + '" value="' + escapeAttribute(part.name) + '"></label>' +
      '<div class="manager-actions">' +
      '<button class="small-button" type="button" data-action="save-part" data-id="' + escapeHtml(part.id) + '">保存</button>' +
      '<button class="small-button danger" type="button" data-action="delete-part" data-id="' + escapeHtml(part.id) + '">削除</button>' +
      "</div>";

    partList.appendChild(item);
  });
}

// 追加済み問題の管理一覧を表示します。
function renderQuestionList(editingQuestionId = "") {
  questionList.innerHTML = "";

  if (appData.questions.length === 0 && appData.parts.length === 0) {
    questionList.innerHTML = '<p class="message">まだ問題がありません。</p>';
    return;
  }

  ["1", "2", "3"].forEach((level) => {
    const parts = appData.parts.filter((part) => part.level === level);
    const questionsWithoutPart = appData.questions.filter((question) => question.level === level && !findPart(question.partId));

    if (parts.length === 0 && questionsWithoutPart.length === 0) {
      return;
    }

    const levelSection = document.createElement("section");
    levelSection.className = "level-manager";
    levelSection.innerHTML = "<h4>Level " + level + "</h4>";

    parts.forEach((part) => {
      levelSection.appendChild(createPartQuestionDetails(part, editingQuestionId));
    });

    if (questionsWithoutPart.length > 0) {
      levelSection.appendChild(createMissingPartDetails(level, questionsWithoutPart, editingQuestionId));
    }

    questionList.appendChild(levelSection);
  });
}

function createPartQuestionDetails(part, editingQuestionId) {
  const questions = appData.questions.filter((question) => question.partId === part.id);
  const details = document.createElement("details");
  details.className = "part-details";
  details.open = questions.some((question) => question.id === editingQuestionId);
  details.innerHTML =
    '<summary><span>' + escapeHtml(part.name) + '</span><span class="count-badge">' + questions.length + "問</span></summary>" +
    '<div class="part-question-list">' +
    (questions.length === 0 ? '<p class="message">このPartにはまだ問題がありません。</p>' : questions.map((question) => renderQuestionItem(question, editingQuestionId)).join("")) +
    "</div>";

  return details;
}

function createMissingPartDetails(level, questions, editingQuestionId) {
  const details = document.createElement("details");
  details.className = "part-details";
  details.open = questions.some((question) => question.id === editingQuestionId);
  details.innerHTML =
    '<summary><span>Partなし</span><span class="count-badge">' + questions.length + "問</span></summary>" +
    '<div class="part-question-list">' +
    questions.map((question) => renderQuestionItem(question, editingQuestionId)).join("") +
    "</div>";

  return details;
}

function renderQuestionItem(question, editingQuestionId) {
  if (question.id === editingQuestionId) {
    return '<article class="question-row is-editing">' +
      '<label>日本語文<textarea rows="3" data-question-ja="' + escapeHtml(question.id) + '">' + escapeHtml(question.japanese) + "</textarea></label>" +
      '<label>英文<textarea rows="3" data-question-en="' + escapeHtml(question.id) + '">' + escapeHtml(question.english) + "</textarea></label>" +
      '<div class="manager-actions">' +
      '<button class="small-button" type="button" data-action="save-question" data-id="' + escapeHtml(question.id) + '">保存</button>' +
      '<button class="small-button" type="button" data-action="cancel-question" data-id="' + escapeHtml(question.id) + '">キャンセル</button>' +
      "</div>" +
      "</article>";
  }

  return '<article class="question-row">' +
    '<p class="question-ja">' + escapeHtml(question.japanese) + "</p>" +
    '<p class="question-en">' + escapeHtml(question.english) + "</p>" +
    '<div class="manager-actions">' +
    '<button class="small-button" type="button" data-action="edit-question" data-id="' + escapeHtml(question.id) + '">編集</button>' +
    '<button class="small-button danger" type="button" data-action="delete-question" data-id="' + escapeHtml(question.id) + '">削除</button>' +
    "</div>" +
    "</article>";
}

function updatePart(partId) {
  const part = findPart(partId);
  const input = document.querySelector("[data-part-name='" + cssEscape(partId) + "']");

  if (!part || !input) {
    return;
  }

  const newName = input.value.trim();

  if (!newName) {
    showMessage(addMessage, "Part名を入力してください。");
    return;
  }

  part.name = newName;
  saveAndRefresh();
  showMessage(addMessage, "Part名を保存しました。");
}

function deletePart(partId) {
  const part = findPart(partId);

  if (!part) {
    return;
  }

  const relatedCount = appData.questions.filter((question) => question.partId === partId).length;
  const confirmed = confirm("Part「" + part.name + "」を削除しますか？関連する問題 " + relatedCount + " 件も削除されます。");

  if (!confirmed) {
    return;
  }

  appData.parts = appData.parts.filter((item) => item.id !== partId);
  appData.questions = appData.questions.filter((question) => question.partId !== partId);
  saveAndRefresh();
  showMessage(addMessage, "Partと関連する問題を削除しました。");
}

function updateQuestion(questionId) {
  const question = findQuestion(questionId);
  const japaneseInput = document.querySelector("[data-question-ja='" + cssEscape(questionId) + "']");
  const englishInput = document.querySelector("[data-question-en='" + cssEscape(questionId) + "']");

  if (!question || !japaneseInput || !englishInput) {
    return;
  }

  const japanese = japaneseInput.value.trim();
  const english = englishInput.value.trim();

  if (!japanese || !english) {
    showMessage(addMessage, "日本語文と英文を両方入力してください。");
    return;
  }

  question.japanese = japanese;
  question.english = english;
  saveAndRefresh();
  showMessage(addMessage, "問題を保存しました。");
}

function deleteQuestion(questionId) {
  const question = findQuestion(questionId);

  if (!question) {
    return;
  }

  const confirmed = confirm("この問題を削除しますか？");

  if (!confirmed) {
    return;
  }

  appData.questions = appData.questions.filter((item) => item.id !== questionId);
  saveAndRefresh();
  showMessage(addMessage, "問題を削除しました。");
}

// 選ばれた条件から、今回出題する問題リストを作ります。
function startQuiz() {
  const selectedQuestions = getQuestionsByRange();
  const answerTarget = getRadioValue("answerTarget");
  const orderMode = getRadioValue("orderMode");

  quizQuestions = selectedQuestions.filter((question) => {
    if (answerTarget === "all") {
      return true;
    }

    if (answerTarget === "bad") {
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
    quizFinishedBox.classList.add("is-hidden");
    showMessage(testMessage, "条件に合う問題がありません。");
    return;
  }

  currentTestLog = {
    id: createId("test"),
    startedAt: new Date().toISOString(),
    rangeLabel: getRangeLabel(),
    orderLabel: orderMode === "random" ? "ランダム" : "順番通り",
    targetLabel: getTargetLabel(answerTarget),
    total: quizQuestions.length,
    ok: 0,
    think: 0,
    bad: 0
  };

  enterQuizMode();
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

// テスト中は設定画面とタブを隠し、問題に集中できる表示にします。
function enterQuizMode() {
  document.body.classList.add("quiz-mode");
  appHeader.classList.add("is-hidden");
  tabNav.classList.add("is-hidden");
  testSetup.classList.add("is-hidden");
  quizFinishedBox.classList.add("is-hidden");
  testMessage.textContent = "";
  quizBox.classList.remove("is-hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exitQuizMode() {
  document.body.classList.remove("quiz-mode");
  appHeader.classList.remove("is-hidden");
  tabNav.classList.remove("is-hidden");
  testSetup.classList.remove("is-hidden");
  quizBox.classList.add("is-hidden");
  quizFinishedBox.classList.add("is-hidden");
  testMessage.textContent = "";
  currentTestLog = null;
}

// 現在の問題を画面に表示します。
function showCurrentQuestion() {
  const question = quizQuestions[currentQuizIndex];
  const part = findPart(question.partId);

  quizCount.textContent = currentQuizIndex + 1 + " / " + quizQuestions.length;
  quizLevelPart.textContent = "Level " + question.level + " / " + (part ? part.name : "Partなし");
  quizJapanese.textContent = question.japanese;
  quizEnglish.textContent = question.english;
  answerBox.classList.add("is-hidden");
}

// 回答結果を問題、回答履歴、テストログに記録します。
function recordAnswer(result) {
  const question = quizQuestions[currentQuizIndex];
  const originalQuestion = findQuestion(question.id);

  if (!originalQuestion || !currentTestLog) {
    return;
  }

  originalQuestion.lastResult = result;
  originalQuestion.totalCount += 1;

  if (result === "ok") {
    originalQuestion.correctCount += 1;
  }

  currentTestLog[result] += 1;

  appData.history.unshift({
    id: createId("history"),
    testId: currentTestLog.id,
    questionId: originalQuestion.id,
    level: originalQuestion.level,
    partId: originalQuestion.partId,
    japanese: originalQuestion.japanese,
    english: originalQuestion.english,
    result,
    answeredAt: new Date().toISOString()
  });

  // 問題ごとの古い回答履歴は、互換性のために最新200件だけ残します。
  appData.history = appData.history.slice(0, 200);

  currentQuizIndex += 1;

  if (currentQuizIndex >= quizQuestions.length) {
    finishQuiz();
    return;
  }

  saveData(appData);
  showCurrentQuestion();
}

function finishQuiz() {
  currentTestLog.finishedAt = new Date().toISOString();
  appData.testLogs.unshift(currentTestLog);
  appData.testLogs = appData.testLogs.slice(0, 100);
  saveData(appData);

  finishSummary.textContent =
    "全" + currentTestLog.total + "問 / 〇 " + currentTestLog.ok +
    " / △ " + currentTestLog.think + " / ✕ " + currentTestLog.bad;

  quizBox.classList.add("is-hidden");
  quizFinishedBox.classList.remove("is-hidden");
  currentTestLog = null;
}

// 学習ログを表示します。旧historyは残しますが、一覧には1回のテスト単位だけを出します。
function renderHistory() {
  const logs = appData.testLogs || [];
  const totalTests = logs.length;
  const totalQuestions = logs.reduce((sum, log) => sum + Number(log.total || 0), 0);
  const totalOk = logs.reduce((sum, log) => sum + Number(log.ok || 0), 0);

  summaryCards.innerHTML = "";
  summaryCards.appendChild(createSummaryCard(String(totalTests), "テスト回数"));
  summaryCards.appendChild(createSummaryCard(String(totalQuestions), "解いた問題数"));
  summaryCards.appendChild(createSummaryCard(totalQuestions ? Math.round((totalOk / totalQuestions) * 100) + "%" : "0%", "〇率"));

  historyList.innerHTML = "";

  if (logs.length === 0) {
    historyList.innerHTML = '<p class="message">まだ学習ログがありません。</p>';
    return;
  }

  logs.slice(0, 50).forEach((log) => {
    const article = document.createElement("article");
    article.className = "history-item log-item";
    article.innerHTML =
      '<div class="log-date">' + escapeHtml(formatDate(log.finishedAt || log.startedAt)) + "</div>" +
      '<p>' + escapeHtml(log.rangeLabel || "出題範囲不明") + " / " + escapeHtml(log.orderLabel || "") + " / " + escapeHtml(log.targetLabel || "") + "</p>" +
      '<div class="log-counts">' +
      "<span>問題 " + Number(log.total || 0) + "</span>" +
      "<span>〇 " + Number(log.ok || 0) + "</span>" +
      "<span>△ " + Number(log.think || 0) + "</span>" +
      "<span>✕ " + Number(log.bad || 0) + "</span>" +
      "</div>";

    historyList.appendChild(article);
  });
}

function createSummaryCard(value, label) {
  const card = document.createElement("div");
  card.className = "summary-card";
  card.innerHTML = "<strong>" + escapeHtml(value) + "</strong><span>" + escapeHtml(label) + "</span>";
  return card;
}

function getRangeLabel() {
  if (rangeMode.value === "level") {
    const selectedLevels = getCheckedValues("levels").map((level) => "Level " + level);
    return "Level選択: " + (selectedLevels.length ? selectedLevels.join(", ") : "未選択");
  }

  const selectedParts = getCheckedValues("parts").map((partId) => {
    const part = findPart(partId);
    return part ? "Level " + part.level + " / " + part.name : "Partなし";
  });

  return "Part選択: " + (selectedParts.length ? selectedParts.join(", ") : "未選択");
}

function getTargetLabel(answerTarget) {
  if (answerTarget === "bad") {
    return "✕のみ";
  }

  if (answerTarget === "weak") {
    return "✕と△のみ";
  }

  return "全問";
}

function getCheckedValues(name) {
  return Array.from(document.querySelectorAll("input[name='" + name + "']:checked")).map((input) => input.value);
}

function getRadioValue(name) {
  const checked = document.querySelector("input[name='" + name + "']:checked");
  return checked ? checked.value : "";
}

function findPart(partId) {
  return appData.parts.find((part) => part.id === partId);
}

function findQuestion(questionId) {
  return appData.questions.find((question) => question.id === questionId);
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

function formatDate(isoText) {
  if (!isoText) {
    return "";
  }

  return new Date(isoText).toLocaleString("ja-JP", {
    year: "numeric",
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

function escapeAttribute(text) {
  return escapeHtml(text).replaceAll("\n", "&#10;");
}

// CSSセレクタにIDを入れるための簡単な逃がし処理です。
function cssEscape(text) {
  if (window.CSS && CSS.escape) {
    return CSS.escape(text);
  }

  return String(text).replaceAll("'", "\\'");
}

function showMessage(element, text) {
  element.textContent = text;
}

saveAndRefresh();
renderHistory();

// 対応しているブラウザでは、オフライン用のサービスワーカーを登録します。
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch((error) => {
    console.warn("サービスワーカー登録に失敗しました", error);
  });
}
