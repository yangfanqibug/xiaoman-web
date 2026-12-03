/* 桌面管家 · 核心与工作台 / 应用 / 文件 / 网页 */

window.App = (function () {
  'use strict';

  /* ---------------- 工具 ---------------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function ymd(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function todayStr() { return ymd(new Date()); }

  function uid() { return Math.random().toString(36).slice(2, 9); }

  function hexA(hex, a) {
    var h = hex.replace('#', '');
    var r = parseInt(h.substring(0, 2), 16);
    var g = parseInt(h.substring(2, 4), 16);
    var b = parseInt(h.substring(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function hashColor(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return 'hsl(' + h + ', 62%, 58%)';
  }

  function load(key, def) {
    try {
      var v = localStorage.getItem('capy.' + key);
      return v === null ? def : JSON.parse(v);
    } catch (e) { return def; }
  }

  function save(key, val) {
    try { localStorage.setItem('capy.' + key, JSON.stringify(val)); } catch (e) { /* 忽略 */ }
  }

  /* 网页版：没有 Electron 的 preload，这里兜一层，保证 8 个页面里能用的照常能用 */
  if (!window.api) {
    document.body.classList.add('web');
    window.api = {
      open: function (u) { try { window.open(u, '_blank', 'noopener'); } catch (e) { } },
      reveal: function () { },
      min: function () { },
      max: function () { },
      close: function () { }
    };
  }

  function needsDesktop(c, title, sub, note) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>' + title + '</h1><span class="sub">' + sub + '</span>';
    c.appendChild(head);
    var card = el('div', 'card desktop-only');
    card.innerHTML = '<div class="do-ic">🖥</div>' +
      '<div class="do-t">这一页要桌面版</div>' +
      '<div class="do-p">' + note + '</div>' +
      '<div class="do-b">下载 Windows 桌面版</div>';
    c.appendChild(card);
  }

  /* ---------------- 数据 ---------------- */
  var db = {
    todos: load('todos', []),
    habits: load('habits', []),
    courses: load('courses', []),
    sites: load('sites', null),
    days: load('days', []),
    note: load('note', ''),
    pomo: load('pomo', { count: 0, minutes: 0, date: todayStr() })
  };

  if (!db.sites) {
    db.sites = [
      { id: uid(), name: '飞书', url: 'https://www.feishu.cn', cat: '办公' },
      { id: uid(), name: '腾讯文档', url: 'https://docs.qq.com', cat: '办公' },
      { id: uid(), name: '钉钉', url: 'https://www.dingtalk.com', cat: '办公' },
      { id: uid(), name: 'GitHub', url: 'https://github.com', cat: '编程' },
      { id: uid(), name: 'CSDN', url: 'https://www.csdn.net', cat: '编程' },
      { id: uid(), name: '掘金', url: 'https://juejin.cn', cat: '编程' },
      { id: uid(), name: 'Figma', url: 'https://www.figma.com', cat: '设计' },
      { id: uid(), name: '站酷', url: 'https://www.zcool.com.cn', cat: '设计' },
      { id: uid(), name: 'DeepSeek', url: 'https://chat.deepseek.com', cat: 'AI' },
      { id: uid(), name: '豆包', url: 'https://www.doubao.com', cat: 'AI' },
      { id: uid(), name: 'Kimi', url: 'https://kimi.moonshot.cn', cat: 'AI' },
      { id: uid(), name: '中国大学MOOC', url: 'https://www.icourse163.org', cat: '学习' },
      { id: uid(), name: 'B站', url: 'https://www.bilibili.com', cat: '娱乐' },
      { id: uid(), name: '小红书', url: 'https://www.xiaohongshu.com', cat: '娱乐' }
    ];
    save('sites', db.sites);
  }

  function persist() {
    save('todos', db.todos);
    save('habits', db.habits);
    save('courses', db.courses);
    save('sites', db.sites);
    save('days', db.days);
    save('note', db.note);
    save('pomo', db.pomo);
    if (window.Cloud && window.Cloud.touch) window.Cloud.touch();
  }

  /* 首次启动放一点示例内容，方便看到完整效果（可随手删掉） */
  if (!load('seeded', false)) {
    var t0 = todayStr();
    var t1 = ymd(new Date(Date.now() + 86400000));
    db.todos = [
      { id: uid(), text: '整理实验报告', date: t0, done: false },
      { id: uid(), text: '背 30 个四级单词', date: t0, done: true },
      { id: uid(), text: '交课程作业', date: t1, done: false },
      { id: uid(), text: '准备答辩 PPT', date: null, done: false }
    ];
    db.habits = [
      { id: uid(), name: '喝水', target: 8, icon: '💧', logs: {} },
      { id: uid(), name: '阅读', target: 1, icon: '📖', logs: {} },
      { id: uid(), name: '运动', target: 1, icon: '🏃', logs: {} }
    ];
    db.courses = [
      { id: uid(), name: '机器学习', teacher: '陈老师', room: '302', day: 1, start: 1 },
      { id: uid(), name: '计算机视觉', teacher: '李老师', room: '实验楼 401', day: 2, start: 3 },
      { id: uid(), name: '算法设计', teacher: '王老师', room: '205', day: 3, start: 5 },
      { id: uid(), name: '自然语言处理', teacher: '张老师', room: '308', day: 4, start: 3 },
      { id: uid(), name: '体育', teacher: '刘老师', room: '操场', day: 5, start: 7 }
    ];
    db.days = [{ id: uid(), name: '期末周', date: '2026-12-28' }];
    db.note = '这周把 CV 实验的报告收尾，顺便看看答辩的稿子。';
    persist();
    save('seeded', true);
  }

  /* ---------------- 运行时 ---------------- */
  var state = {
    view: 'workbench',
    apps: null,
    places: null,
    appCat: '全部',
    appQuery: '',
    filePlace: null,
    filePath: null,
    fileCat: '全部',
    files: [],
    webCat: '全部',
    calMonth: new Date(),
    selDate: todayStr(),
    weather: null
  };

  /* ---------------- 导航 ---------------- */
  var views = {};

  function switchView(name) {
    state.view = name;
    $$('.nav-item').forEach(function (b) {
      b.classList.toggle('on', b.dataset.view === name);
    });
    render();
  }

  function render() {
    var c = $('#content');
    var fn = views[state.view];
    c.innerHTML = '';
    if (fn) fn(c);
  }

  /* ---------------- 弹窗 ---------------- */
  var modalCb = null;

  function openModal(title, fields, cb) {
    $('#modalTitle').textContent = title;

    var box = $('#modalFields');
    box.innerHTML = '';

    fields.forEach(function (f) {
      var wrap = el('div', 'fld');
      wrap.appendChild(el('label', '', f.label));
      var input;
      if (f.type === 'select') {
        input = el('select');
        f.options.forEach(function (o) {
          var op = el('option', '', o.label);
          op.value = o.value;
          input.appendChild(op);
        });
      } else {
        input = el('input');
        input.type = f.type || 'text';
        input.placeholder = f.placeholder || '';
        if (f.value !== undefined && f.value !== null) input.value = f.value;
      }
      input.dataset.key = f.key;
      wrap.appendChild(input);
      box.appendChild(wrap);
    });

    modalCb = cb;
    $('#modal').classList.add('on');
    var first = box.querySelector('input, select');
    if (first) setTimeout(function () { first.focus(); }, 50);
  }

  function closeModal() {
    $('#modal').classList.remove('on');
    modalCb = null;
  }

  $('#mCancel').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', function (e) {
    if (e.target === $('#modal')) closeModal();
  });
  $('#mOk').addEventListener('click', function () {
    if (!modalCb) return closeModal();
    var out = {};
    $$('#modalFields [data-key]').forEach(function (i) {
      out[i.dataset.key] = i.value.trim();
    });
    modalCb(out);
    closeModal();
  });

  /* ---------------- 工作台 ---------------- */
  var WEATHER_TEXT = {
    0: '晴', 1: '多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾',
    51: '小雨', 53: '小雨', 55: '中雨', 61: '小雨', 63: '中雨', 65: '大雨',
    71: '小雪', 73: '中雪', 75: '大雪', 80: '阵雨', 81: '阵雨', 82: '强阵雨',
    95: '雷阵雨', 96: '雷阵雨', 99: '雷阵雨'
  };

  function fetchWeather(cb) {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=22.27&longitude=113.58&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FShanghai&forecast_days=1';
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.current) throw new Error('bad');
      cb({
        temp: Math.round(j.current.temperature_2m),
        code: j.current.weather_code,
        max: Math.round(j.daily.temperature_2m_max[0]),
        min: Math.round(j.daily.temperature_2m_min[0])
      });
    }).catch(function () {
      cb(null);
    });
  }

  function weekDays() {
    var now = new Date();
    var day = now.getDay() === 0 ? 7 : now.getDay();
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (day - 1));
    var out = [];
    for (var i = 0; i < 7; i++) {
      out.push(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
    }
    return out;
  }

  function renderWorkbench(c) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>工作台</h1><span class="sub">今天要做什么，一眼看到</span>';
    c.appendChild(head);

    var grid = el('div', 'wo-grid');

    /* 天气 */
    var weather = el('div', 'wo-card c-weather');
    weather.innerHTML =
      '<div class="wo-head"><h5>天 气</h5></div>' +
      '<div class="w-main"><div class="w-temp" id="wTemp">--</div><div class="w-city">珠海</div></div>' +
      '<div class="w-desc" id="wDesc">正在获取…</div>' +
      '<div class="w-range" id="wRange">—</div>';
    grid.appendChild(weather);

    /* 时钟 */
    var clock = el('div', 'wo-card c-clock');
    clock.innerHTML =
      '<div class="wo-head"><h5>时 间</h5></div>' +
      '<div class="clock-big" id="woClock">--:--</div>' +
      '<div class="clock-date" id="woDate">—</div>';
    grid.appendChild(clock);

    /* 今日待办 */
    var todoCard = el('div', 'wo-card c-todo');
    todoCard.innerHTML = '<div class="wo-head"><h5>今 天 要 做 的</h5><button class="mini" id="woAddTodo">+</button></div>' +
      '<div class="mini-todos" id="woTodos"></div>';
    grid.appendChild(todoCard);

    /* 便签 */
    var noteCard = el('div', 'wo-card c-note');
    noteCard.innerHTML = '<div class="wo-head"><h5>便 签</h5></div>' +
      '<textarea class="note-area" id="woNote" placeholder="随手写点什么…"></textarea>';
    grid.appendChild(noteCard);

    /* 本周日历 */
    var cal = el('div', 'wo-card c-cal');
    cal.innerHTML = '<div class="wo-head"><h5>这 一 周</h5></div><div class="cal-week" id="woWeek"></div>';
    grid.appendChild(cal);

    /* 打卡进度 */
    var habit = el('div', 'wo-card c-habit');
    habit.innerHTML = '<div class="wo-head"><h5>今 日 打 卡</h5></div><div id="woHabits"></div>';
    grid.appendChild(habit);

    /* 倒数日 */
    var dayCard = el('div', 'wo-card c-days');
    dayCard.innerHTML = '<div class="wo-head"><h5>倒 数 日</h5><button class="mini" id="woAddDay">+</button></div><div id="woDays"></div>';
    grid.appendChild(dayCard);

    /* 常用应用 */
    var apps = el('div', 'wo-card c-apps');
    apps.innerHTML = '<div class="wo-head"><h5>常 用 应 用</h5></div>' +
      (window.api && window.api.listApps
        ? '<div class="app-mini" id="woApps"></div>'
        : '<div class="wo-hint">桌面版里显示，点一下直接打开</div>');
    grid.appendChild(apps);

    /* 最近文件 */
    var recent = el('div', 'wo-card c-recent');
    recent.innerHTML = '<div class="wo-head"><h5>最 近 文 件</h5></div>' +
      (window.api && window.api.listPlaces
        ? '<div class="recent-list" id="woRecent"></div>'
        : '<div class="wo-hint">桌面版里显示，桌面最近改动的东西</div>');
    grid.appendChild(recent);

    c.appendChild(grid);

    /* --- 填充 --- */

    // 天气
    if (state.weather) paintWeather(state.weather);
    else fetchWeather(function (w) {
      state.weather = w;
      paintWeather(w);
    });

    // 时钟
    paintClock();
    if (window.__woTimer) clearInterval(window.__woTimer);
    window.__woTimer = setInterval(paintClock, 1000);

    // 待办
    paintWoTodos();
    $('#woAddTodo').addEventListener('click', function () { addTodoDialog(); });

    // 便签
    var note = $('#woNote');
    note.value = db.note;
    var t = null;
    note.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { db.note = note.value; save('note', db.note); }, 400);
    });

    // 本周
    paintWeek();

    // 打卡
    paintWoHabits();

    // 倒数日
    paintWoDays();
    $('#woAddDay').addEventListener('click', function () { addDayDialog(); });

    // 应用
    loadApps(function () { paintWoApps(); });

    // 最近文件
    loadPlaces(function () { paintRecent(); });
  }

  function paintWeather(w) {
    var temp = $('#wTemp');
    if (!temp) return;
    if (!w) {
      temp.textContent = '--';
      $('#wDesc').textContent = '暂时获取不到天气';
      $('#wRange').textContent = '检查一下网络';
      return;
    }
    temp.textContent = w.temp + '°';
    $('#wDesc').textContent = WEATHER_TEXT[w.code] || '未知';
    $('#wRange').textContent = '最低 ' + w.min + '° · 最高 ' + w.max + '°';
  }

  function paintClock() {
    var n = $('#woClock');
    if (!n) return;
    var d = new Date();
    n.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    $('#woDate').textContent = d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) +
      ' 周' + ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  }

  function paintWoTodos() {
    var box = $('#woTodos');
    if (!box) return;
    var list = db.todos.filter(function (t) {
      return !t.date || t.date === todayStr();
    }).sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); }).slice(0, 5);

    if (!list.length) {
      box.innerHTML = '<div style="font-size:11.5px;color:var(--faint);padding:6px 4px;">还没有待办，点右上角 +</div>';
      return;
    }
    box.innerHTML = list.map(function (t) {
      return '<div class="mini-todo ' + (t.done ? 'done' : '') + '" data-id="' + t.id + '"><div class="dot"></div><span>' +
        t.text.replace(/</g, '&lt;') + '</span></div>';
    }).join('');
    $$('.mini-todo', box).forEach(function (n) {
      n.addEventListener('click', function () {
        var id = n.dataset.id;
        db.todos.forEach(function (t) { if (t.id === id) t.done = !t.done; });
        persist();
        paintWoTodos();
      });
    });
  }

  function paintWeek() {
    var box = $('#woWeek');
    if (!box) return;
    var ds = weekDays();
    var names = ['一', '二', '三', '四', '五', '六', '日'];
    var today = todayStr();

    box.innerHTML = ds.map(function (d, i) {
      var key = ymd(d);
      var items = db.todos.filter(function (t) { return t.date === key; }).slice(0, 3);
      var evs = items.map(function (t) {
        return '<div class="de ' + (t.done ? 'gray' : '') + '">' + t.text.replace(/</g, '&lt;') + '</div>';
      }).join('');
      return '<div class="cal-day ' + (key === today ? 'today' : '') + '">' +
        '<div class="dh">' + names[i] + ' ' + d.getDate() + '</div>' + evs + '</div>';
    }).join('');
  }

  function paintWoHabits() {
    var box = $('#woHabits');
    if (!box) return;
    if (!db.habits.length) {
      box.innerHTML = '<div style="font-size:11.5px;color:var(--faint);padding:6px 4px;">还没有习惯</div>';
      return;
    }
    var today = todayStr();
    box.innerHTML = db.habits.slice(0, 3).map(function (h) {
      var done = (h.logs && h.logs[today]) || 0;
      var pct = Math.min(100, Math.round(done / h.target * 100));
      return '<div class="habit-row"><div style="flex:1;"><div class="hn">' + h.name + '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="hv">' + done + '/' + h.target + '</div></div>';
    }).join('');
  }

  function paintWoDays() {
    var box = $('#woDays');
    if (!box) return;
    if (!db.days.length) {
      box.innerHTML = '<div style="font-size:11.5px;color:var(--faint);padding:6px 4px;">加一个日子</div>';
      return;
    }
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var list = db.days.map(function (d) {
      var t = new Date(d.date + 'T00:00:00');
      return { d: d, diff: Math.round((t - today) / 86400000) };
    }).filter(function (x) { return x.diff >= 0; })
      .sort(function (a, b) { return a.diff - b.diff; }).slice(0, 3);

    box.innerHTML = list.map(function (x) {
      var txt = x.diff === 0 ? '今天' : x.diff + ' 天';
      return '<div class="day-row"><div class="dn ' + (x.diff <= 7 ? 'near' : '') + '">' + txt + '</div>' +
        '<div class="dt">' + x.d.name.replace(/</g, '&lt;') + '</div></div>';
    }).join('');
  }

  function paintWoApps() {
    var box = $('#woApps');
    if (!box || !state.apps) return;
    box.innerHTML = state.apps.slice(0, 12).map(function (a) {
      var inner = a.icon
        ? '<img src="' + a.icon + '">'
        : '<span>' + a.name.slice(0, 1) + '</span>';
      var bg = a.icon ? '' : 'background:' + hashColor(a.name) + ';';
      return '<div class="ai ' + (a.icon ? '' : 'fb') + '" data-path="' + a.path.replace(/"/g, '&quot;') + '" title="' +
        a.name.replace(/"/g, '&quot;') + '" style="' + bg + '">' + inner + '</div>';
    }).join('');
    $$('.ai', box).forEach(function (n) {
      n.addEventListener('click', function () { window.api.open(n.dataset.path); });
    });
  }

  function paintRecent() {
    var box = $('#woRecent');
    if (!box || !state.places) return;
    var desktop = state.places.filter(function (p) { return p.name === '桌面'; })[0];
    if (!desktop) return;

    window.api.listDir(desktop.path).then(function (items) {
      var box2 = $('#woRecent');
      if (!box2) return;
      var sorted = items.slice().sort(function (a, b) { return b.mtime - a.mtime; }).slice(0, 6);
      box2.innerHTML = sorted.map(function (it) {
        var ic = it.icon ? '<img src="' + it.icon + '">' : '<span style="font-size:10px;color:var(--faint);">' +
          (it.isDir ? '夹' : (it.ext || '·').slice(0, 2)) + '</span>';
        var t = new Date(it.mtime);
        return '<div class="recent-item" data-path="' + it.path.replace(/"/g, '&quot;') + '">' + ic +
          '<span class="rn">' + it.name + '</span><span class="rt">' + (t.getMonth() + 1) + '/' + t.getDate() + '</span></div>';
      }).join('');
      $$('.recent-item', box2).forEach(function (n) {
        n.addEventListener('click', function () { window.api.open(n.dataset.path); });
      });
    }).catch(function () {
      var box3 = $('#woRecent');
      if (box3) box3.innerHTML = '<div class="wo-hint">桌面暂时读不了</div>';
    });
  }

  /* ---------------- 应用 ---------------- */
  var APP_CATS = ['全部', '办公', '设计', '开发', '沟通', '娱乐', '工具', '其他'];

  var CAT_WORDS = {
    办公: ['word', 'excel', 'powerpoint', 'ppt', 'wps', 'office', 'outlook', 'pdf', 'adobe acrobat', 'onenote', 'foxit', 'xmind'],
    设计: ['photoshop', 'illustrator', 'figma', 'sketch', 'premiere', 'after effects', 'blender', 'cad', '剪映', '美图', 'canva', '3ds'],
    开发: ['visual studio', 'code', 'pycharm', 'idea', 'webstorm', 'git', 'docker', 'python', 'node', 'anaconda', 'cmd', 'powershell', 'terminal', 'navicat', 'postman', 'unity', 'keil', 'arduino', 'mobaxterm'],
    沟通: ['微信', 'wechat', 'qq', 'tim', '钉钉', 'dingtalk', '飞书', 'lark', 'teams', 'zoom', '腾讯会议', 'mail'],
    娱乐: ['bilibili', '哔哩', '网易云', 'qq音乐', 'steam', 'epic', '游戏', '抖音', 'potplayer', 'vlc', '爱奇艺', '优酷'],
    工具: ['压缩', '7-zip', 'winrar', '下载', 'chrome', 'edge', 'firefox', 'browser', '截图', 'snipaste', 'everything', 'typora', 'notion', 'obsidian', 'clash', 'v2ray'],
    其他: []
  };

  function classifyApp(name) {
    var low = name.toLowerCase();
    for (var cat in CAT_WORDS) {
      if (cat === '其他') continue;
      for (var i = 0; i < CAT_WORDS[cat].length; i++) {
        if (low.indexOf(CAT_WORDS[cat][i]) !== -1) return cat;
      }
    }
    return '其他';
  }

  function loadApps(cb) {
    if (state.apps) { if (cb) cb(); return; }
    if (!window.api.listApps) { state.apps = []; if (cb) cb(); return; }
    window.api.listApps().then(function (list) {
      state.apps = list.map(function (a) {
        a.cat = classifyApp(a.name);
        return a;
      });
      if (cb) cb();
    });
  }

  function renderApps(c) {
    if (!window.api.listApps) {
      return needsDesktop(c, '应用', '电脑里的应用，一页找齐',
        '浏览器读不到你电脑上装了什么，也启动不了本地程序。桌面版会扫描桌面和开始菜单，把应用按办公、设计、开发分好类，点一下就打开。');
    }
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>应用</h1><span class="sub">电脑里的应用，一页找齐</span>';
    c.appendChild(head);

    var tabs = el('div', 'tabs');
    tabs.innerHTML = APP_CATS.map(function (t) {
      return '<button class="tab ' + (state.appCat === t ? 'on' : '') + '" data-cat="' + t + '">' + t + '</button>';
    }).join('');
    c.appendChild(tabs);

    var panel = el('div', 'card');
    panel.style.minHeight = '420px';
    panel.innerHTML = '<div class="empty-tip">正在读取应用…</div>';
    c.appendChild(panel);

    $$('.tab', tabs).forEach(function (b) {
      b.addEventListener('click', function () {
        state.appCat = b.dataset.cat;
        renderApps(c);
      });
    });

    loadApps(function () {
      var list = state.apps.filter(function (a) {
        if (state.appCat !== '全部' && a.cat !== state.appCat) return false;
        if (state.appQuery && a.name.toLowerCase().indexOf(state.appQuery) === -1) return false;
        return true;
      });

      panel.innerHTML = list.length
        ? '<div class="icon-grid">' + list.map(function (a) {
            var inner = a.icon ? '<img src="' + a.icon + '">' : '<span>' + a.name.slice(0, 1) + '</span>';
            var style = a.icon ? '' : 'background:' + hashColor(a.name) + ';';
            return '<div class="icon-cell" data-path="' + a.path.replace(/"/g, '&quot;') + '" title="' + a.name.replace(/"/g, '&quot;') + '">' +
              '<div class="ii ' + (a.icon ? '' : 'fb') + '" style="' + style + '">' + inner + '</div>' +
              '<div class="in">' + a.name + '</div></div>';
          }).join('') + '</div>'
        : '<div class="empty-tip">这一类里没有应用</div>';

      $$('.icon-cell', panel).forEach(function (n) {
        n.addEventListener('click', function () { window.api.open(n.dataset.path); });
        n.addEventListener('contextmenu', function (e) {
          e.preventDefault();
          window.api.reveal(n.dataset.path);
        });
      });
    });
  }

  /* ---------------- 文件 ---------------- */
  var FILE_CATS = ['全部', '文件夹', '文档', '图片', '视频', '压缩包', '其他'];

  var FILE_EXT = {
    文档: ['doc', 'docx', 'pdf', 'txt', 'md', 'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'json', 'rtf'],
    图片: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg', 'heic', 'ico'],
    视频: ['mp4', 'mkv', 'mov', 'avi', 'wmv', 'flv', 'webm', 'ts'],
    压缩包: ['zip', 'rar', '7z', 'tar', 'gz', 'iso']
  };

  function fileCat(it) {
    if (it.isDir) return '文件夹';
    for (var cat in FILE_EXT) {
      if (FILE_EXT[cat].indexOf(it.ext) !== -1) return cat;
    }
    return '其他';
  }

  function loadPlaces(cb) {
    if (state.places) { if (cb) cb(); return; }
    if (!window.api.listPlaces) { state.places = []; if (cb) cb(); return; }
    window.api.listPlaces().then(function (p) {
      state.places = p;
      if (p.length) state.filePath = p[0].path;
      if (cb) cb();
    }).catch(function () {
      state.places = [];
      if (cb) cb();
    });
  }

  function parentOf(p) {
    var i = p.lastIndexOf('\\');
    if (i <= 2) return p;
    return p.slice(0, i);
  }

  function shortPath(p) {
    if (!p) return '';
    var parts = p.replace(/\\/g, '/').split('/').filter(Boolean);
    if (parts.length <= 3) return p;
    return parts[0] + ' / … / ' + parts.slice(-2).join(' / ');
  }

  function renderFiles(c) {
    if (!window.api.listPlaces) {
      return needsDesktop(c, '文件', '桌面、下载、磁盘，想找哪个点哪个',
        '浏览器没有文件系统权限，列不出你的磁盘。桌面版能直接读桌面、下载、文档、图片、视频和各个盘符，双击就在系统里打开。');
    }
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>文件</h1><span class="sub">桌面、下载、磁盘，想找哪个点哪个</span>';
    c.appendChild(head);

    var placeTabs = el('div', 'tabs');
    placeTabs.innerHTML = '<button class="tab" data-p="__loading">读取中…</button>';
    c.appendChild(placeTabs);

    var catTabs = el('div', 'tabs');
    catTabs.innerHTML = FILE_CATS.map(function (t) {
      return '<button class="tab ' + (state.fileCat === t ? 'on' : '') + '" data-cat="' + t + '">' + t + '</button>';
    }).join('');
    c.appendChild(catTabs);

    var panel = el('div', 'card');
    panel.style.minHeight = '420px';
    panel.innerHTML =
      '<div class="crumb"><button class="mini" data-back="1">‹</button>' +
      '<span class="cpath">—</span><span class="ccount"></span></div>' +
      '<div class="fbody"><div class="empty-tip">正在读取…</div></div>';
    c.appendChild(panel);

    $$('.tab', catTabs).forEach(function (b) {
      b.addEventListener('click', function () {
        state.fileCat = b.dataset.cat;
        renderFiles(c);
      });
    });

    loadPlaces(function () {
      if (!state.filePath) state.filePath = state.places.length ? state.places[0].path : null;

      placeTabs.innerHTML = state.places.map(function (p) {
        return '<button class="tab ' + (state.filePath === p.path ? 'on' : '') + '" data-p="' +
          p.path.replace(/"/g, '&quot;') + '">' + p.name + '</button>';
      }).join('');
      $$('.tab', placeTabs).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.p === '__loading') return;
          state.filePath = b.dataset.p;
          renderFiles(c);
        });
      });

      var cur = state.filePath;
      if (!cur) {
        panel.querySelector('.fbody').innerHTML = '<div class="empty-tip">没找到可读的位置</div>';
        return;
      }

      var crumb = panel.querySelector('.crumb');
      crumb.querySelector('.cpath').textContent = shortPath(cur);
      crumb.querySelector('.cpath').title = cur;
      crumb.querySelector('[data-back]').addEventListener('click', function () {
        state.filePath = parentOf(state.filePath);
        renderFiles(c);
      });

      window.api.listDir(cur).then(function (items) {
        var body = panel.querySelector('.fbody');
        if (!body) return;

        var list = items.filter(function (it) {
          if (state.fileCat !== '全部' && fileCat(it) !== state.fileCat) return false;
          return true;
        });

        crumb.querySelector('.ccount').textContent = list.length + ' 项';

        body.innerHTML = list.length
          ? '<div class="icon-grid">' + list.map(function (a) {
              var inner = a.icon ? '<img src="' + a.icon + '">' : '<span>' +
                (a.isDir ? '夹' : (a.ext || '·').slice(0, 2)) + '</span>';
              var style = a.icon ? '' : 'background:' + hashColor(a.name) + ';';
              return '<div class="icon-cell" data-path="' + a.path.replace(/"/g, '&quot;') + '" data-dir="' + (a.isDir ? 1 : 0) + '" title="' + a.name.replace(/"/g, '&quot;') + '">' +
                '<div class="ii ' + (a.icon ? '' : 'fb') + '" style="' + style + '">' + inner + '</div>' +
                '<div class="in">' + a.name + '</div></div>';
            }).join('') + '</div>'
          : '<div class="empty-tip">这个位置没有这一类的文件</div>';

        $$('.icon-cell', body).forEach(function (n) {
          n.addEventListener('click', function () {
            if (n.dataset.dir === '1') {
              state.filePath = n.dataset.path;
              renderFiles(c);
            } else {
              window.api.open(n.dataset.path);
            }
          });
          n.addEventListener('contextmenu', function (e) {
            e.preventDefault();
            window.api.reveal(n.dataset.path);
          });
        });
      }).catch(function () {
        var body = panel.querySelector('.fbody');
        if (body) body.innerHTML = '<div class="empty-tip">这个位置读不了，换个地方看看</div>';
      });
    });
  }

  /* ---------------- 网页 ---------------- */
  var WEB_CATS = ['全部', '办公', '编程', '设计', 'AI', '学习', '娱乐'];

  function renderWeb(c) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>网页</h1><span class="sub">常用网址收进一个入口，点开就到</span>';
    c.appendChild(head);

    var tabs = el('div', 'tabs');
    tabs.innerHTML = WEB_CATS.map(function (t) {
      return '<button class="tab ' + (state.webCat === t ? 'on' : '') + '" data-cat="' + t + '">' + t + '</button>';
    }).join('') + '<button class="tab" data-add="1" style="margin-left:auto;">+ 添加网址</button>';
    c.appendChild(tabs);

    var panel = el('div', 'card');
    panel.style.minHeight = '360px';
    c.appendChild(panel);

    var list = db.sites.filter(function (s) {
      return state.webCat === '全部' || s.cat === state.webCat;
    });

    panel.innerHTML = '<div class="icon-grid">' + list.map(function (s) {
      var host = s.url.replace(/^https?:\/\//, '').split('/')[0];
      var label = /[\u4e00-\u9fa5]/.test(s.name) ? s.name.slice(0, 1) : s.name.slice(0, 2).toUpperCase();
      return '<div class="icon-cell" data-url="' + s.url.replace(/"/g, '&quot;') + '" title="' + s.url + '">' +
        '<div class="ii fb web-ico" style="background:' + hashColor(host) + ';">' +
        '<span>' + label + '</span>' +
        '<img data-host="' + host + '" data-step="0" src="https://' + host + '/favicon.ico" alt="">' +
        '</div>' +
        '<div class="in">' + s.name + '</div></div>';
    }).join('') + '</div>';

    /* 站点图标多档回退：站内 favicon → favicon.im → duckduckgo → 首字母块 */
    $$('.web-ico img', panel).forEach(function (img) {
      img.addEventListener('load', function () {
        if (img.naturalWidth > 1) img.parentNode.classList.add('has-img');
        else img.dispatchEvent(new Event('error'));
      });
      img.addEventListener('error', function () {
        var host = img.dataset.host;
        var step = +(img.dataset.step || 0) + 1;
        var srcs = [
          'https://' + host + '/favicon.ico',
          'https://favicon.im/' + host,
          'https://icons.duckduckgo.com/ip3/' + host + '.ico',
          'https://www.google.com/s2/favicons?sz=64&domain=' + host
        ];
        if (step >= srcs.length) { img.remove(); return; }
        img.dataset.step = String(step);
        img.src = srcs[step];
      });
    });

    $$('.icon-cell', panel).forEach(function (n) {
      n.addEventListener('click', function () { window.api.open(n.dataset.url); });
      n.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        var url = n.dataset.url;
        var site = db.sites.filter(function (x) { return x.url === url; })[0];
        if (!confirm('从常用网址里移除「' + (site ? site.name : url) + '」？')) return;
        db.sites = db.sites.filter(function (x) { return x.url !== url; });
        persist();
        renderWeb(c);
      });
    });

    $$('.tab', tabs).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.add) {
          openModal('添加网址', [
            { key: 'name', label: '名称', placeholder: '比如：腾讯文档' },
            { key: 'url', label: '网址', placeholder: 'https://…' },
            { key: 'cat', label: '分类', type: 'select', options: WEB_CATS.filter(function (x) { return x !== '全部'; }).map(function (x) { return { label: x, value: x }; }) }
          ], function (v) {
            if (!v.name || !v.url) return;
            if (!/^https?:\/\//.test(v.url)) v.url = 'https://' + v.url;
            db.sites.push({ id: uid(), name: v.name, url: v.url, cat: v.cat });
            persist();
            renderWeb(c);
          });
          return;
        }
        state.webCat = b.dataset.cat;
        renderWeb(c);
      });
    });
  }

  /* ---------------- 待办 / 倒数日 弹窗（共用） ---------------- */

  function addTodoDialog() {
    openModal('新增待办', [
      { key: 'text', label: '做什么', placeholder: '比如：交实验报告' },
      { key: 'date', label: '哪天（可不填）', type: 'date' }
    ], function (v) {
      if (!v.text) return;
      db.todos.unshift({ id: uid(), text: v.text, date: v.date || null, done: false });
      persist();
      if (state.view === 'workbench') paintWoTodos();
      if (state.view === 'calendar') render();
    });
  }

  function addDayDialog() {
    openModal('新增倒数日', [
      { key: 'name', label: '叫什么', placeholder: '比如：答辩' },
      { key: 'date', label: '日期', type: 'date' }
    ], function (v) {
      if (!v.name || !v.date) return;
      db.days.push({ id: uid(), name: v.name, date: v.date });
      persist();
      if (state.view === 'workbench') paintWoDays();
      if (state.view === 'calendar') render();
    });
  }

  /* ---------------- 全局搜索 ---------------- */
  var gsPanel = null;

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function closeSearchPanel() {
    if (gsPanel) { gsPanel.remove(); gsPanel = null; }
  }

  function openSearchPanel(kw) {
    var inp = $('#globalSearch');
    if (!inp) return;
    if (!state.apps && window.api.listApps) {
      loadApps(function () { openSearchPanel(kw); });
      return;
    }
    var rect = inp.getBoundingClientRect();
    if (!gsPanel) {
      gsPanel = el('div', 'gs-panel');
      document.body.appendChild(gsPanel);
      gsPanel.addEventListener('click', function (e) {
        var r = e.target.closest('.gs-row');
        if (!r) return;
        var act = r.dataset.act, val = r.dataset.val;
        closeSearchPanel();
        $('#globalSearch').value = '';
        state.appQuery = '';
        if (act === 'app') window.api.open(val);
        else if (act === 'site') window.api.open(val);
        else if (act === 'todo') switchView('calendar');
      });
    }
    gsPanel.style.left = rect.left + 'px';
    gsPanel.style.top = (rect.bottom + 8) + 'px';
    gsPanel.style.width = Math.max(340, rect.width) + 'px';

    function row(text, sub, act, val) {
      return '<div class="gs-row" data-act="' + act + '" data-val="' + escHtml(val) + '">' +
        '<span class="gs-t">' + escHtml(text) + '</span>' +
        (sub ? '<span class="gs-s">' + escHtml(sub) + '</span>' : '') + '</div>';
    }

    var apps = (state.apps || []).filter(function (a) {
      return a.name.toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 5);

    var sites = db.sites.filter(function (s) {
      return s.name.toLowerCase().indexOf(kw) !== -1 || s.url.toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 5);

    var todos = db.todos.filter(function (t) {
      return t.text.toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 5);

    var html = '';
    if (apps.length) {
      html += '<div class="gs-g"><h6>应 用</h6>' + apps.map(function (a) {
        return row(a.name, a.cat || '', 'app', a.path);
      }).join('') + '</div>';
    }
    if (sites.length) {
      html += '<div class="gs-g"><h6>网 页</h6>' + sites.map(function (s) {
        return row(s.name, s.url.replace(/^https?:\/\//, '').split('/')[0], 'site', s.url);
      }).join('') + '</div>';
    }
    if (todos.length) {
      html += '<div class="gs-g"><h6>待 办</h6>' + todos.map(function (t) {
        return row(t.text, t.date ? t.date.slice(5).replace('-', '/') : '未安排', 'todo', t.id);
      }).join('') + '</div>';
    }

    gsPanel.innerHTML = html || '<div class="gs-empty">没找到「' + escHtml(kw) + '」相关的东西</div>';
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    $$('.nav-item').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.view); });
    });

    var d = new Date();
    var names = ['日', '一', '二', '三', '四', '五', '六'];
    $('#todayLabel').textContent = (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + names[d.getDay()];

    $('#wmin').addEventListener('click', function () { window.api.min(); });
    $('#wmax').addEventListener('click', function () { window.api.max(); });
    $('#wclose').addEventListener('click', function () { window.api.close(); });

    if (load('theme', 'cool') === 'warm') document.body.classList.add('warm');

    $('#btnTheme').addEventListener('click', function () {
      var warm = document.body.classList.toggle('warm');
      save('theme', warm ? 'warm' : 'cool');
    });

    $('#globalSearch').addEventListener('input', function (e) {
      var v = e.target.value.trim();
      state.appQuery = v.toLowerCase();
      if (v) openSearchPanel(v.toLowerCase());
      else closeSearchPanel();
    });

    $('#globalSearch').addEventListener('focus', function (e) {
      if (e.target.value.trim()) openSearchPanel(e.target.value.trim().toLowerCase());
    });

    $('#globalSearch').addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeSearchPanel(); e.target.blur(); }
      if (e.key === 'Enter' && gsPanel) {
        var first = gsPanel.querySelector('.gs-row');
        if (first) first.click();
      }
    });

    document.addEventListener('mousedown', function (e) {
      if (!gsPanel) return;
      if (e.target === $('#globalSearch') || gsPanel.contains(e.target)) return;
      closeSearchPanel();
    });

    switchView('workbench');
  }

  return {
    views: views,
    state: state,
    db: db,
    persist: persist,
    switchView: switchView,
    render: render,
    renderApps: renderApps,
    renderFiles: renderFiles,
    renderWeb: renderWeb,
    renderWorkbench: renderWorkbench,
    openModal: openModal,
    addTodoDialog: addTodoDialog,
    addDayDialog: addDayDialog,
    paintWo: {
      todos: paintWoTodos,
      days: paintWoDays,
      habits: paintWoHabits,
      week: paintWeek,
      apps: paintWoApps
    },
    tools: {
      $: $, $$: $$, el: el, ymd: ymd, todayStr: todayStr, uid: uid,
      pad: pad, hexA: hexA, hashColor: hashColor, load: load, save: save
    },
    boot: boot
  };
})();

App.views.workbench = function (c) { App.renderWorkbench(c); };
App.views.apps = function (c) { App.renderApps(c); };
App.views.files = function (c) { App.renderFiles(c); };
App.views.web = function (c) { App.renderWeb(c); };

App.boot();
