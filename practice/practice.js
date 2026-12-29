/**
 * 練習區邏輯：選擇題、實作題批改、成績寫入
 */

const HTML_QUIZ = [
  {
    q: 'HTML 的全名是？',
    options: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyper Transfer Main Link'],
    answer: 0
  },
  {
    q: '下列哪個標籤用來放網頁「看不見」的設定（編碼、標題等）？',
    options: ['<body>', '<head>', '<main>', '<section>'],
    answer: 1
  },
  {
    q: '一個頁面建議有幾個 <h1>？',
    options: ['越多越好', '剛好 3 個', '通常 1 個', '不能使用 h1'],
    answer: 2
  },
  {
    q: '宣告 HTML5 文件的正確寫法是？',
    options: ['<!DOCTYPE html5>', '<!DOCTYPE HTML PUBLIC>', '<!DOCTYPE html>', '<html5>'],
    answer: 2
  },
  {
    q: '段落應使用哪個標籤？',
    options: ['<div>', '<span>', '<p>', '<br>'],
    answer: 2
  }
];

const JS_QUIZ = [
  {
    q: '在 JavaScript 中，宣告一個可以重新賦值的變數，建議用？',
    options: ['var', 'let', 'const', 'define'],
    answer: 1
  },
  {
    q: '下列哪個是正確的字串寫法？',
    options: ['let s = 你好', "let s = '你好'", 'let s = 你好;', 'string s = "你好"'],
    answer: 1
  },
  {
    q: 'if (條件) { ... } 中，條件為假時會執行？',
    options: ['if 區塊', 'else 區塊（若有寫）', '一定報錯', '跳過整個程式'],
    answer: 1
  },
  {
    q: '陣列 arr = [10, 20, 30]，arr[1] 的值是？',
    options: ['10', '20', '30', 'undefined'],
    answer: 1
  },
  {
    q: '要選取頁面中 id 為 "app" 的元素，常用？',
    options: ['document.getElement("app")', 'document.getElementById("app")', 'document.query("#app")', 'window.findId("app")'],
    answer: 1
  }
];

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  renderQuiz('html-quiz-list', HTML_QUIZ, 'html');
  renderQuiz('js-quiz-list', JS_QUIZ, 'js');
  bindSubmit();
  bindCodeChecks();
});

function initTabs() {
  const tabs = document.querySelectorAll('#tabs button');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.getElementById('panel-' + btn.dataset.panel).classList.add('active');
    });
  });
}

function renderQuiz(containerId, questions, prefix) {
  const el = document.getElementById(containerId);
  el.innerHTML = questions.map((item, i) => `
    <div class="quiz-item" data-index="${i}">
      <div class="quiz-q">${i + 1}. ${item.q}</div>
      <div class="quiz-options">
        ${item.options.map((opt, j) => `
          <label>
            <input type="radio" name="${prefix}-q${i}" value="${j}">
            ${opt}
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function bindSubmit() {
  document.getElementById('submit-html-quiz').addEventListener('click', () => {
    gradeQuiz(HTML_QUIZ, 'html', 'html-quiz-score', 'practice-html-quiz');
  });
  document.getElementById('submit-js-quiz').addEventListener('click', () => {
    gradeQuiz(JS_QUIZ, 'js', 'js-quiz-score', 'practice-js-quiz');
  });
}

function gradeQuiz(questions, prefix, scoreElId, scoreKey) {
  let correct = 0;
  questions.forEach((item, i) => {
    const selected = document.querySelector(`input[name="${prefix}-q${i}"]:checked`);
    const labels = document.querySelectorAll(`input[name="${prefix}-q${i}"]`);
    labels.forEach(inp => {
      const lab = inp.parentElement;
      lab.classList.remove('correct', 'wrong');
      if (Number(inp.value) === item.answer) lab.classList.add('correct');
      if (selected && inp === selected && Number(inp.value) !== item.answer) {
        lab.classList.add('wrong');
      }
    });
    if (selected && Number(selected.value) === item.answer) correct++;
  });

  const total = questions.length;
  const score = Math.round((correct / total) * 100);
  const scoreEl = document.getElementById(scoreElId);
  scoreEl.style.display = 'block';
  scoreEl.textContent = `得分：${score} 分（${correct} / ${total} 題正確）`;

  if (window.LearningProgress) {
    window.LearningProgress.saveScore(scoreKey, score);
  }
}

function bindCodeChecks() {
  document.getElementById('check-html-code').addEventListener('click', checkHtmlCode);
  document.getElementById('check-js-code').addEventListener('click', checkJsCode);
}

function checkHtmlCode() {
  const code = document.getElementById('html-code-input').value.toLowerCase();
  const result = document.getElementById('html-code-result');
  const checks = [
    { ok: code.includes('<!doctype html>'), msg: '需有 <!DOCTYPE html>' },
    { ok: /<html[^>]*lang\s*=\s*["']zh-hant["']/.test(code), msg: 'html 需設定 lang="zh-Hant"' },
    { ok: code.includes('<head>') && code.includes('</head>'), msg: '需有 head 區塊' },
    { ok: code.includes('charset'), msg: 'head 內需有 charset' },
    { ok: code.includes('<title>') && code.includes('</title>'), msg: '需有 title' },
    { ok: code.includes('<body>') && code.includes('</body>'), msg: '需有 body 區塊' },
    { ok: /<h1[\s>]/.test(code) && code.includes('</h1>'), msg: 'body 內需有 h1' },
    { ok: /<p[\s>]/.test(code) && code.includes('</p>'), msg: 'body 內需有 p' }
  ];
  const failed = checks.filter(c => !c.ok);
  result.classList.add('show');
  if (failed.length === 0) {
    result.className = 'result-box show pass';
    result.textContent = '✓ 全部檢查通過！結構正確。';
    if (window.LearningProgress) {
      window.LearningProgress.saveScore('practice-html-code', 100);
      window.LearningProgress.markComplete('practice-html-code');
    }
  } else {
    result.className = 'result-box show fail';
    result.innerHTML = '尚未通過：<br>' + failed.map(f => '· ' + f.msg).join('<br>');
  }
}

function checkJsCode() {
  const code = document.getElementById('js-code-input').value;
  const result = document.getElementById('js-code-result');
  result.classList.add('show');

  try {
    // 在隔離範圍執行使用者程式碼
    const fn = new Function(code + '\n; return typeof greet === "function" ? greet : null;');
    const greet = fn();
    if (typeof greet !== 'function') {
      result.className = 'result-box show fail';
      result.textContent = '找不到函式 greet，請確認有定義 function greet(name) { ... }';
      return;
    }
    const tests = [
      { input: '小明', expect: '你好, 小明!' },
      { input: 'World', expect: '你好, World!' },
      { input: '', expect: '你好, !' }
    ];
    const fails = [];
    tests.forEach(t => {
      const got = greet(t.input);
      if (got !== t.expect) {
        fails.push(`greet("${t.input}") 應為 "${t.expect}"，實際得到 ${JSON.stringify(got)}`);
      }
    });
    if (fails.length === 0) {
      result.className = 'result-box show pass';
      result.textContent = '✓ 測試全部通過！函式正確。';
      if (window.LearningProgress) {
        window.LearningProgress.saveScore('practice-js-code', 100);
        window.LearningProgress.markComplete('practice-js-code');
      }
    } else {
      result.className = 'result-box show fail';
      result.innerHTML = fails.map(f => '· ' + f).join('<br>');
    }
  } catch (e) {
    result.className = 'result-box show fail';
    result.textContent = '執行錯誤：' + e.message;
  }
}
