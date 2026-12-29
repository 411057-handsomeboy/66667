/**
 * 學習進度、紀錄與成就管理模組
 * 使用 localStorage 儲存所有資料
 */

const STORAGE_KEY = 'html_js_learning_platform';

const DEFAULT_DATA = {
  progress: {},
  scores: {},
  notes: {},
  studyTime: {},
  lastStudy: null,
  totalStudySeconds: 0,
  achievements: {},   // { "rank-i": { unlockedAt: timestamp }, ... }
  seenToasts: {}      // 已顯示過的成就提示，避免重複彈出
};

/* ===== 成就定義 =====
 * 階級型：程式學生 I → II → III → IV → V → VI → 程式畢業生
 * 里程碑型：完成特定週、寫筆記、累計時間等
 */
const ACHIEVEMENT_DEFS = [
  // —— 階級（依完成單元數）——
  {
    id: 'rank-i',
    name: '程式學生 I',
    desc: '完成第 1 個單元',
    icon: '🌱',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 1
  },
  {
    id: 'rank-ii',
    name: '程式學生 II',
    desc: '完成 3 個單元',
    icon: '🌿',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 3
  },
  {
    id: 'rank-iii',
    name: '程式學生 III',
    desc: '完成 6 個單元',
    icon: '🌳',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 6
  },
  {
    id: 'rank-iv',
    name: '程式學生 IV',
    desc: '完成 9 個單元',
    icon: '⭐',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 9
  },
  {
    id: 'rank-v',
    name: '程式學生 V',
    desc: '完成 12 個單元',
    icon: '🌟',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 12
  },
  {
    id: 'rank-vi',
    name: '程式學生 VI',
    desc: '完成 15 個單元',
    icon: '💫',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 15
  },
  {
    id: 'rank-graduate',
    name: '程式畢業生',
    desc: '完成全部 18 個單元',
    icon: '🎓',
    type: 'rank',
    condition: (ctx) => ctx.completed >= 18
  },
  // —— 週次里程碑 ——
  {
    id: 'week1-clear',
    name: 'HTML 入門者',
    desc: '完成第 1 週全部課程',
    icon: '📄',
    type: 'milestone',
    condition: (ctx) => ctx.week1 >= 6
  },
  {
    id: 'week2-clear',
    name: 'JS 初學者',
    desc: '完成第 2 週全部課程',
    icon: '⚡',
    type: 'milestone',
    condition: (ctx) => ctx.week2 >= 6
  },
  {
    id: 'week3-clear',
    name: '綜合實戰者',
    desc: '完成第 3 週全部課程',
    icon: '🚀',
    type: 'milestone',
    condition: (ctx) => ctx.week3 >= 6
  },
  // —— 其他 ——
  {
    id: 'first-note',
    name: '勤筆記',
    desc: '寫下第一則學習筆記',
    icon: '📝',
    type: 'special',
    condition: (ctx) => ctx.noteCount >= 1
  },
  {
    id: 'study-30min',
    name: '專注半小時',
    desc: '累計學習滿 30 分鐘',
    icon: '⏱️',
    type: 'special',
    condition: (ctx) => ctx.totalSeconds >= 1800
  },
  {
    id: 'study-2h',
    name: '學習達人',
    desc: '累計學習滿 2 小時',
    icon: '🔥',
    type: 'special',
    condition: (ctx) => ctx.totalSeconds >= 7200
  }
];

function getData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    return { ...structuredClone(DEFAULT_DATA), ...JSON.parse(raw) };
  } catch (e) {
    console.error('讀取資料失敗', e);
    return structuredClone(DEFAULT_DATA);
  }
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('儲存資料失敗', e);
  }
}

/* ===== 進度 ===== */
function markComplete(lessonId) {
  const data = getData();
  data.progress[lessonId] = true;
  data.lastStudy = Date.now();
  saveData(data);
  // 檢查並解鎖成就
  const newlyUnlocked = checkAndUnlockAchievements();
  return newlyUnlocked;
}

function markIncomplete(lessonId) {
  const data = getData();
  data.progress[lessonId] = false;
  saveData(data);
  // 不撤回已解鎖成就（成就一經獲得就保留）
}

function isComplete(lessonId) {
  return !!getData().progress[lessonId];
}

function getCompletedCount(prefix = '') {
  const data = getData();
  return Object.keys(data.progress)
    .filter(k => k.startsWith(prefix) && data.progress[k])
    .length;
}

/* ===== 分數 ===== */
function saveScore(practiceId, score) {
  const data = getData();
  data.scores[practiceId] = score;
  data.lastStudy = Date.now();
  saveData(data);
  checkAndUnlockAchievements();
}

function getScore(practiceId) {
  return getData().scores[practiceId] ?? null;
}

/* ===== 筆記 ===== */
function saveNote(lessonId, text) {
  const data = getData();
  data.notes[lessonId] = text;
  saveData(data);
  if (text && text.trim()) {
    checkAndUnlockAchievements();
  }
}

function getNote(lessonId) {
  return getData().notes[lessonId] || '';
}

/* ===== 學習時間 ===== */
function addStudyTime(lessonId, seconds) {
  if (seconds <= 0) return;
  const data = getData();
  data.studyTime[lessonId] = (data.studyTime[lessonId] || 0) + seconds;
  data.totalStudySeconds = (data.totalStudySeconds || 0) + seconds;
  data.lastStudy = Date.now();
  saveData(data);
  checkAndUnlockAchievements();
}

function getStudyTime(lessonId) {
  return getData().studyTime[lessonId] || 0;
}

function getTotalStudyTime() {
  return getData().totalStudySeconds || 0;
}

function formatTime(seconds) {
  if (seconds < 60) return `${seconds} 秒`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) return s > 0 ? `${m} 分 ${s} 秒` : `${m} 分鐘`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h} 小時 ${rm} 分鐘`;
}

/* ===== 統計 ===== */
function getOverallProgress() {
  const totalLessons = 18;
  const completed = getCompletedCount();
  return {
    completed,
    total: totalLessons,
    percent: Math.round((completed / totalLessons) * 100)
  };
}

function getWeekProgress(weekNum) {
  const total = 6;
  const completed = getCompletedCount(`week${weekNum}`);
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100)
  };
}

/* ===== 成就系統 ===== */
function buildContext() {
  const data = getData();
  const noteCount = Object.keys(data.notes).filter(k => data.notes[k] && data.notes[k].trim()).length;
  return {
    completed: getCompletedCount(),
    week1: getCompletedCount('week1'),
    week2: getCompletedCount('week2'),
    week3: getCompletedCount('week3'),
    noteCount,
    totalSeconds: data.totalStudySeconds || 0
  };
}

/** 檢查條件，解鎖新成就，回傳本次新解鎖的列表 */
function checkAndUnlockAchievements() {
  const data = getData();
  if (!data.achievements) data.achievements = {};
  const ctx = buildContext();
  const newly = [];

  ACHIEVEMENT_DEFS.forEach(def => {
    if (data.achievements[def.id]) return; // 已解鎖
    if (def.condition(ctx)) {
      data.achievements[def.id] = { unlockedAt: Date.now() };
      newly.push(def);
    }
  });

  if (newly.length > 0) {
    saveData(data);
  }
  return newly;
}

/** 取得所有成就狀態（含是否已解鎖） */
function getAllAchievements() {
  const data = getData();
  const unlocked = data.achievements || {};
  return ACHIEVEMENT_DEFS.map(def => ({
    ...def,
    unlocked: !!unlocked[def.id],
    unlockedAt: unlocked[def.id]?.unlockedAt || null
  }));
}

/** 目前最高階級名稱 */
function getCurrentRank() {
  const all = getAllAchievements().filter(a => a.type === 'rank' && a.unlocked);
  if (all.length === 0) return { name: '尚未開始', icon: '📖', id: null };
  // 定義順序就是從低到高，取最後一個已解鎖的
  return all[all.length - 1];
}

/** 下一個未解鎖的階級 */
function getNextRank() {
  const all = getAllAchievements().filter(a => a.type === 'rank');
  return all.find(a => !a.unlocked) || null;
}

// 匯出
window.LearningProgress = {
  getData,
  markComplete,
  markIncomplete,
  isComplete,
  getCompletedCount,
  saveScore,
  getScore,
  saveNote,
  getNote,
  addStudyTime,
  getStudyTime,
  getTotalStudyTime,
  formatTime,
  getOverallProgress,
  getWeekProgress,
  // 成就
  checkAndUnlockAchievements,
  getAllAchievements,
  getCurrentRank,
  getNextRank,
  ACHIEVEMENT_DEFS
};
