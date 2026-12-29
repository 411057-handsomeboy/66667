/**
 * 共用功能：主題切換、導航高亮、學習計時器、完成按鈕、筆記自動儲存
 */

const THEME_KEY = 'html_js_theme';
const CUSTOM_COLOR_KEY = 'html_js_custom_color';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  injectThemeUI();
  highlightCurrentNav();
  initStudyTimer();
  initCompleteButton();
  initNotes();
});

/* ===== 主題系統 ===== */
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'amber';
  const customColor = localStorage.getItem(CUSTOM_COLOR_KEY);

  if (saved === 'custom' && customColor) {
    applyCustomColor(customColor);
  } else {
    document.documentElement.setAttribute('data-theme', saved);
  }
}

function setTheme(themeName) {
  localStorage.setItem(THEME_KEY, themeName);
  // 清除自訂色
  document.documentElement.style.removeProperty('--primary');
  document.documentElement.style.removeProperty('--primary-dark');
  document.documentElement.style.removeProperty('--primary-light');
  document.documentElement.style.removeProperty('--primary-soft');
  document.documentElement.setAttribute('data-theme', themeName);
  updateSwatchActive(themeName);
}

function applyCustomColor(hex) {
  localStorage.setItem(THEME_KEY, 'custom');
  localStorage.setItem(CUSTOM_COLOR_KEY, hex);

  // 由主色推算深色與淺色
  const dark = shadeColor(hex, -25);
  const light = shadeColor(hex, 85);
  const soft = shadeColor(hex, 70);

  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.setProperty('--primary', hex);
  document.documentElement.style.setProperty('--primary-dark', dark);
  document.documentElement.style.setProperty('--primary-light', light);
  document.documentElement.style.setProperty('--primary-soft', soft);
  updateSwatchActive('custom');
}

// 簡單調整顏色明度
function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + Math.round(2.55 * percent)));
  return '#' + (0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function updateSwatchActive(themeName) {
  document.querySelectorAll('.theme-swatch').forEach(el => {
    el.classList.toggle('active', el.dataset.theme === themeName);
  });
}

function injectThemeUI() {
  // 在導航列加入主題按鈕
  const navInner = document.querySelector('.navbar-inner');
  if (!navInner) return;

  // 避免重複注入
  if (document.getElementById('theme-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'theme-btn';
  btn.className = 'theme-btn';
  btn.title = '切換主題顏色';
  btn.innerHTML = '🎨';
  btn.setAttribute('aria-label', '切換主題顏色');
  navInner.appendChild(btn);

  // 主題面板
  const panel = document.createElement('div');
  panel.id = 'theme-panel';
  panel.className = 'theme-panel';
  panel.innerHTML = `
    <h4>選擇暖色主題</h4>
    <div class="theme-swatches">
      <button class="theme-swatch" data-theme="amber" title="琥珀橘"></button>
      <button class="theme-swatch" data-theme="terracotta" title="陶土黃"></button>
      <button class="theme-swatch" data-theme="rose" title="玫瑰紅"></button>
      <button class="theme-swatch" data-theme="olive" title="橄欖綠"></button>
      <button class="theme-swatch" data-theme="cocoa" title="可可棕"></button>
    </div>
    <div class="theme-custom">
      <label for="custom-color">自訂主色</label>
      <input type="color" id="custom-color" value="#c2410c">
    </div>
  `;
  document.body.appendChild(panel);

  // 開關面板
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== btn) {
      panel.classList.remove('open');
    }
  });

  // 點選預設主題
  panel.querySelectorAll('.theme-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      setTheme(swatch.dataset.theme);
    });
  });

  // 自訂顏色
  const colorInput = document.getElementById('custom-color');
  const savedCustom = localStorage.getItem(CUSTOM_COLOR_KEY);
  if (savedCustom) colorInput.value = savedCustom;

  colorInput.addEventListener('input', () => {
    applyCustomColor(colorInput.value);
  });

  // 初始化高亮
  const current = localStorage.getItem(THEME_KEY) || 'amber';
  updateSwatchActive(current);
}

/* ===== 導航高亮 ===== */
function highlightCurrentNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    // 簡單比對：路徑包含連結目標檔名
    const target = href.split('/').pop();
    if (target && path.endsWith(target)) {
      link.classList.add('active');
    }
  });
}

/* ===== 學習計時器 ===== */
let studyStartTime = null;
let currentLessonId = null;

function initStudyTimer() {
  const timerEl = document.getElementById('study-timer');
  if (!timerEl) return;

  currentLessonId = timerEl.dataset.lessonId;
  if (!currentLessonId) return;

  studyStartTime = Date.now();

  setInterval(() => {
    if (!studyStartTime) return;
    const elapsed = Math.floor((Date.now() - studyStartTime) / 1000);
    const total = (window.LearningProgress?.getStudyTime(currentLessonId) || 0) + elapsed;
    timerEl.textContent = `本次 ${window.LearningProgress.formatTime(elapsed)} · 累計 ${window.LearningProgress.formatTime(total)}`;
  }, 1000);

  window.addEventListener('beforeunload', saveCurrentStudyTime);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveCurrentStudyTime();
    } else {
      studyStartTime = Date.now();
    }
  });
}

function saveCurrentStudyTime() {
  if (!studyStartTime || !currentLessonId) return;
  const elapsed = Math.floor((Date.now() - studyStartTime) / 1000);
  if (elapsed > 0 && window.LearningProgress) {
    window.LearningProgress.addStudyTime(currentLessonId, elapsed);
  }
  studyStartTime = Date.now();
}

/* ===== 完成按鈕 ===== */
function initCompleteButton() {
  const btn = document.getElementById('complete-btn');
  const section = document.getElementById('complete-section');
  if (!btn || !section) return;

  const lessonId = btn.dataset.lessonId;
  if (!lessonId) return;

  updateCompleteUI(lessonId, section, btn);

  btn.addEventListener('click', () => {
    if (window.LearningProgress.isComplete(lessonId)) {
      window.LearningProgress.markIncomplete(lessonId);
    } else {
      const newly = window.LearningProgress.markComplete(lessonId);
      saveCurrentStudyTime();
      if (newly && newly.length > 0) {
        showAchievementToasts(newly);
      }
    }
    updateCompleteUI(lessonId, section, btn);
  });
}

/** 成就解鎖浮動提示 */
function showAchievementToasts(achievements) {
  achievements.forEach((ach, i) => {
    setTimeout(() => {
      const toast = document.createElement('div');
      toast.className = 'ach-toast';
      toast.innerHTML = `
        <div class="ach-toast-icon">${ach.icon}</div>
        <div class="ach-toast-body">
          <div class="ach-toast-label">成就解鎖！</div>
          <div class="ach-toast-name">${ach.name}</div>
          <div class="ach-toast-desc">${ach.desc}</div>
        </div>
      `;
      document.body.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('show'));
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
      }, 3200);
    }, i * 800);
  });
}

function updateCompleteUI(lessonId, section, btn) {
  const done = window.LearningProgress.isComplete(lessonId);
  if (done) {
    section.classList.add('completed');
    btn.textContent = '✓ 已完成（點擊取消）';
    btn.classList.remove('btn-primary');
    btn.classList.add('btn-success');
  } else {
    section.classList.remove('completed');
    btn.textContent = '標記為已完成';
    btn.classList.add('btn-primary');
    btn.classList.remove('btn-success');
  }
}

/* ===== 筆記自動儲存 ===== */
function initNotes() {
  const textarea = document.getElementById('lesson-notes');
  const savedMsg = document.getElementById('notes-saved');
  if (!textarea) return;

  const lessonId = textarea.dataset.lessonId;
  if (!lessonId) return;

  textarea.value = window.LearningProgress.getNote(lessonId);

  let saveTimeout = null;
  textarea.addEventListener('input', () => {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      window.LearningProgress.saveNote(lessonId, textarea.value);
      if (savedMsg) {
        savedMsg.classList.add('show');
        setTimeout(() => savedMsg.classList.remove('show'), 1500);
      }
    }, 600);
  });
}

/* ===== 首頁儀表板 ===== */
function updateDashboard() {
  if (!window.LearningProgress) return;

  const overall = window.LearningProgress.getOverallProgress();
  const totalTime = window.LearningProgress.getTotalStudyTime();

  const percentEl = document.getElementById('overall-percent');
  const completedEl = document.getElementById('overall-completed');
  const totalEl = document.getElementById('overall-total');
  const timeEl = document.getElementById('total-study-time');
  const barEl = document.getElementById('overall-bar');

  if (percentEl) percentEl.textContent = overall.percent + '%';
  if (completedEl) completedEl.textContent = overall.completed;
  if (totalEl) totalEl.textContent = overall.total;
  if (timeEl) timeEl.textContent = window.LearningProgress.formatTime(totalTime);
  if (barEl) barEl.style.width = overall.percent + '%';

  for (let w = 1; w <= 3; w++) {
    const wp = window.LearningProgress.getWeekProgress(w);
    const weekBar = document.getElementById(`week${w}-bar`);
    const weekText = document.getElementById(`week${w}-progress-text`);
    if (weekBar) weekBar.style.width = wp.percent + '%';
    if (weekText) weekText.textContent = `${wp.completed} / ${wp.total} 完成`;
  }
}

window.updateDashboard = updateDashboard;
