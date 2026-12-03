/* 桌面管家 · 日程 / 打卡 / 课程表 / 番茄钟 */

(function () {
  'use strict';

  var A = window.App;
  var T = A.tools;
  var db = A.db;
  var state = A.state;
  var el = T.el;
  var $ = T.$;
  var $$ = T.$$;
  var ymd = T.ymd;
  var todayStr = T.todayStr;
  var uid = T.uid;
  var pad = T.pad;

  /* ==================== 日程 ==================== */

  var MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

  function prettyDate(key) {
    var p = key.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return (+p[1]) + ' 月 ' + (+p[2]) + ' 日 · 周' + w;
  }

  function renderCalendar(c) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>日程</h1><span class="sub">今天要做什么，日历和待办放在一起</span>';
    head.innerHTML += '<button class="btn primary" id="calAdd" style="margin-left:auto;">+ 新增待办</button>';
    c.appendChild(head);

    var wrap = el('div', 'sched-wrap');

    /* --- 月历 --- */
    var mcard = el('div', 'card month');
    var y = state.calMonth.getFullYear();
    var m = state.calMonth.getMonth();

    mcard.innerHTML =
      '<div class="month-head"><div class="m">' + y + ' 年 ' + MONTH_NAMES[m] + '</div>' +
      '<div class="month-nav"><button data-nav="-1">‹</button><button data-nav="0">今</button><button data-nav="1">›</button></div></div>' +
      '<div class="week-head"><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div><div>日</div></div>' +
      '<div class="month-grid" id="monthGrid"></div>';

    wrap.appendChild(mcard);

    /* --- 右侧分组 --- */
    var side = el('div', 'card');
    side.innerHTML = '<div class="todo-groups" id="groups"></div>';
    wrap.appendChild(side);

    c.appendChild(wrap);

    function paintMonth() {
      var first = new Date(y, m, 1);
      var startDow = first.getDay() === 0 ? 7 : first.getDay(); // 1..7，周一为1
      var start = new Date(y, m, 1 - (startDow - 1));
      var today = todayStr();

      var cells = [];
      for (var i = 0; i < 42; i++) {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        var key = ymd(d);
        var out = d.getMonth() !== m;
        var has = db.todos.some(function (t) { return t.date === key && !t.done; });
        cells.push('<div class="month-cell ' + (out ? 'out' : '') + ' ' +
          (key === today ? 'today' : '') + ' ' + (key === state.selDate ? 'sel' : '') +
          '" data-d="' + key + '"><span class="dnum">' + d.getDate() + '</span>' +
          (has ? '<span class="mk"></span>' : '') + '</div>');
      }
      var g = $('#monthGrid');
      g.innerHTML = cells.join('');
      $$('.month-cell', g).forEach(function (n) {
        n.addEventListener('click', function () {
          state.selDate = n.dataset.d;
          paintMonth();
          paintGroups();
        });
      });
    }

    function itemHtml(t, cls) {
      return '<div class="g-item ' + cls + ' ' + (t.done ? 'done' : '') + '" data-id="' + t.id + '">' +
        '<div class="cb"></div><span>' + t.text.replace(/</g, '&lt;') + '</span>' +
        (t.date ? '<span class="gd">' + t.date.slice(5).replace('-', '/') + '</span>' : '<span class="gd">未安排</span>') +
        '</div>';
    }

    function paintGroups() {
      var today = todayStr();
      var sel = state.selDate;

      var late = db.todos.filter(function (t) { return t.date && t.date < today && !t.done; });
      var onDay = db.todos.filter(function (t) { return t.date === today; });
      var selDay = sel !== today ? db.todos.filter(function (t) { return t.date === sel; }) : [];
      var free = db.todos.filter(function (t) { return !t.date; });

      var html = '';

      if (late.length) {
        html += '<div class="group"><h4>已逾期 · ' + late.length + '</h4>' +
          late.map(function (t) { return itemHtml(t, 'late'); }).join('') + '</div>';
      }

      html += '<div class="group"><h4>今天 · ' + onDay.length + '</h4>' +
        (onDay.length ? onDay.map(function (t) { return itemHtml(t, 'today-i'); }).join('')
          : '<div style="font-size:11.5px;color:var(--faint);padding:4px 2px;">今天还没有安排</div>') + '</div>';

      if (sel !== today) {
        html += '<div class="group"><h4>' + prettyDate(sel) + ' · ' + selDay.length + '</h4>' +
          (selDay.length ? selDay.map(function (t) { return itemHtml(t, ''); }).join('')
            : '<div style="font-size:11.5px;color:var(--faint);padding:4px 2px;">这一天还没有安排</div>') + '</div>';
      }

      html += '<div class="group"><h4>未安排 · ' + free.length + '</h4>' +
        (free.length ? free.map(function (t) { return itemHtml(t, ''); }).join('')
          : '<div style="font-size:11.5px;color:var(--faint);padding:4px 2px;">没有待安排的事</div>') + '</div>';

      var box = $('#groups');
      box.innerHTML = html;

      $$('.g-item', box).forEach(function (n) {
        n.addEventListener('click', function () {
          var id = n.dataset.id;
          db.todos.forEach(function (t) { if (t.id === id) t.done = !t.done; });
          A.persist();
          paintMonth();
          paintGroups();
        });
      });
    }

    /* 月份切换 */
    $$('.month-nav button', mcard).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = parseInt(b.dataset.nav, 10);
        if (n === 0) state.calMonth = new Date();
        else state.calMonth = new Date(y, m + n, 1);
        renderCalendar(c);
      });
    });

    $('#calAdd').addEventListener('click', function () {
      A.openModal('新增待办', [
        { key: 'text', label: '做什么', placeholder: '比如：交实验报告' },
        { key: 'date', label: '哪天（可不填）', type: 'date', value: state.selDate }
      ], function (v) {
        if (!v.text) return;
        db.todos.push({ id: uid(), text: v.text, date: v.date || null, done: false });
        A.persist();
        renderCalendar(c);
      });
    });

    paintMonth();
    paintGroups();
  }

  /* ==================== 打卡 ==================== */

  var HABIT_ICONS = ['💧', '📖', '🏃', '🧘', '🌙', '✍️', '🍎', '💪'];

  function renderHabit(c) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>打卡</h1><span class="sub">给小习惯打个卡，每天进度看得见</span>';
    head.innerHTML += '<button class="btn primary" id="habitAdd" style="margin-left:auto;">+ 新增习惯</button>';
    c.appendChild(head);

    var wrap = el('div', 'habit-wrap');

    var left = el('div', 'card');
    left.innerHTML = db.habits.length
      ? db.habits.map(function (h) {
          var today = todayStr();
          var done = (h.logs && h.logs[today]) || 0;
          var pct = Math.min(100, Math.round(done / h.target * 100));
          return '<div class="habit-item" data-id="' + h.id + '">' +
            '<div class="habit-ico">' + (h.icon || '💧') + '</div>' +
            '<div class="habit-info"><div class="hn">' + h.name + '</div>' +
            '<div class="hb"><div class="bar"><i style="width:' + pct + '%"></i></div></div></div>' +
            '<div class="habit-ctrl"><button data-act="minus">−</button>' +
            '<span class="num">' + done + ' / ' + h.target + '</span>' +
            '<button data-act="plus">+1</button></div></div>';
        }).join('')
      : '<div class="empty-tip">还没有习惯，点右上角新增一个</div>';

    var right = el('div', 'card habit-right');
    right.innerHTML = '<div class="big" id="habitToday">—</div><div class="lab">今天完成</div>' +
      '<div class="hlab">最近 7 天</div><div class="habit-week" id="habitWeek"></div>';

    wrap.appendChild(left);
    wrap.appendChild(right);
    c.appendChild(wrap);

    function updateRight() {
      var today = todayStr();
      var done = 0, total = 0;
      db.habits.forEach(function (h) {
        var n = (h.logs && h.logs[today]) || 0;
        total += h.target;
        done += Math.min(n, h.target);
      });
      var tEl = $('#habitToday');
      if (tEl) tEl.textContent = done + ' / ' + total;

      var wk = $('#habitWeek');
      if (!wk) return;
      var cols = '';
      for (var i = 6; i >= 0; i--) {
        var d = new Date();
        d.setDate(d.getDate() - i);
        var k = ymd(d);
        var dn = 0, tt = 0;
        db.habits.forEach(function (h) {
          tt += h.target;
          dn += Math.min((h.logs && h.logs[k]) || 0, h.target);
        });
        var p = tt ? Math.round(dn / tt * 100) : 0;
        cols += '<div class="habit-col"><div class="habit-bar"><i style="height:' + p + '%"></i></div>' +
          '<div class="d">' + (i === 0 ? '今' : (d.getMonth() + 1) + '/' + d.getDate()) + '</div></div>';
      }
      wk.innerHTML = cols;
    }
    updateRight();

    $$('.habit-item', left).forEach(function (n) {
      $$('.habit-ctrl button', n).forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var id = n.dataset.id;
          var today = todayStr();
          db.habits.forEach(function (h) {
            if (h.id !== id) return;
            if (!h.logs) h.logs = {};
            var cur = h.logs[today] || 0;
            if (b.dataset.act === 'plus') h.logs[today] = Math.min(h.target, cur + 1);
            else h.logs[today] = Math.max(0, cur - 1);
          });
          A.persist();
          renderHabit(c);
        });
      });
      n.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        if (!confirm('删掉这个习惯？')) return;
        db.habits = db.habits.filter(function (x) { return x.id !== n.dataset.id; });
        A.persist();
        renderHabit(c);
      });
    });

    $('#habitAdd').addEventListener('click', function () {
      A.openModal('新增习惯', [
        { key: 'name', label: '习惯名称', placeholder: '比如：每天喝水' },
        { key: 'target', label: '每天目标次数', type: 'number', value: '1' }
      ], function (v) {
        if (!v.name) return;
        db.habits.push({
          id: uid(),
          name: v.name,
          target: Math.max(1, parseInt(v.target, 10) || 1),
          icon: HABIT_ICONS[db.habits.length % HABIT_ICONS.length],
          logs: {}
        });
        A.persist();
        renderHabit(c);
      });
    });
  }

  /* ==================== 课程表 ==================== */

  var PERIODS = [
    { n: 1, t: '08:00\n08:45' },
    { n: 2, t: '08:55\n09:40' },
    { n: 3, t: '10:00\n10:45' },
    { n: 4, t: '10:55\n11:40' },
    { n: 5, t: '14:00\n14:45' },
    { n: 6, t: '14:55\n15:40' },
    { n: 7, t: '16:00\n16:45' },
    { n: 8, t: '16:55\n17:40' }
  ];

  function renderCourse(c) {
    c.innerHTML = '';
    var head = el('div', 'view-head');
    head.innerHTML = '<h1>课程表</h1><span class="sub">哪天、几点、在哪个教室，一张表看懂</span>';
    head.innerHTML += '<button class="btn primary" id="courseAdd" style="margin-left:auto;">+ 添加课程</button>';
    c.appendChild(head);

    var card = el('div', 'card');
    var grid = el('div', 'course-wrap');

    var names = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    var todayIdx = new Date().getDay() === 0 ? 7 : new Date().getDay();
    var dates = [];
    var now = new Date();
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (todayIdx - 1));
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      dates.push((d.getMonth() + 1) + '/' + d.getDate());
    }

    /* 表头 */
    grid.appendChild(el('div', 'ch', '节次'));
    names.forEach(function (nm, i) {
      grid.appendChild(el('div', 'ch ' + (i + 1 === todayIdx ? 'today' : ''), nm + '<br>' + dates[i]));
    });

    /* 行 */
    PERIODS.forEach(function (p) {
      grid.appendChild(el('div', 'cv', p.n + '<br>' + p.t.split('\n')[0]));

      for (var day = 1; day <= 7; day++) {
        var cs = db.courses.filter(function (x) { return x.day === day && x.start === p.n; });
        var cell = el('div', 'course-cell');

        if (cs.length) {
          var course = cs[0];
          var colorIdx = 1 + (db.courses.indexOf(course) % 5);
          cell.classList.add('c' + colorIdx);
          cell.dataset.id = course.id;
          cell.innerHTML = '<div class="cn">' + course.name + '</div>' +
            (course.teacher ? '<div class="ct">' + course.teacher + '</div>' : '') +
            (course.room ? '<div class="cr">' + course.room + '</div>' : '');
        } else {
          cell.classList.add('empty');
          cell.dataset.day = day;
          cell.dataset.start = p.n;
        }

        grid.appendChild(cell);
      }
    });

    card.appendChild(grid);
    c.appendChild(card);

    $$('.course-cell', grid).forEach(function (n) {
      n.addEventListener('click', function () {
        if (n.dataset.id) {
          var course = db.courses.filter(function (x) { return x.id === n.dataset.id; })[0];
          A.openModal('编辑课程', [
            { key: 'name', label: '课程名称', value: course.name },
            { key: 'teacher', label: '老师', value: course.teacher || '' },
            { key: 'room', label: '教室', value: course.room || '' }
          ], function (v) {
            if (!v.name) return;
            course.name = v.name;
            course.teacher = v.teacher;
            course.room = v.room;
            A.persist();
            renderCourse(c);
          });
          // 右键删除提示
          return;
        }
        addCourseDialog(c, n.dataset.day, n.dataset.start);
      });

      n.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        if (!n.dataset.id) return;
        if (!confirm('删掉这节课程？')) return;
        db.courses = db.courses.filter(function (x) { return x.id !== n.dataset.id; });
        A.persist();
        renderCourse(c);
      });
    });

    $('#courseAdd').addEventListener('click', function () {
      addCourseDialog(c, 1, 1);
    });
  }

  function addCourseDialog(c, day, start) {
    A.openModal('添加课程', [
      { key: 'name', label: '课程名称', placeholder: '比如：高等数学' },
      { key: 'teacher', label: '老师', placeholder: '选填' },
      { key: 'room', label: '教室', placeholder: '比如：302' },
      {
        key: 'day', label: '星期几', type: 'select', value: String(day),
        options: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(function (x, i) {
          return { label: x, value: String(i + 1) };
        })
      },
      {
        key: 'start', label: '第几节', type: 'select', value: String(start),
        options: PERIODS.map(function (p) { return { label: '第 ' + p.n + ' 节', value: String(p.n) }; })
      }
    ], function (v) {
      if (!v.name) return;
      db.courses.push({
        id: uid(),
        name: v.name,
        teacher: v.teacher,
        room: v.room,
        day: parseInt(v.day, 10),
        start: parseInt(v.start, 10)
      });
      A.persist();
      renderCourse(c);
    });
  }

  /* ==================== 番茄钟 ==================== */

  var MODES = {
    focus: { label: '专注', min: 25, color: '#e08a3c' },
    short: { label: '短休息', min: 5, color: '#25a06b' },
    long: { label: '长休息', min: 15, color: '#3b6ef5' }
  };

  var pomo = {
    mode: 'focus',
    left: 25 * 60,
    total: 25 * 60,
    running: false,
    timer: null,
    round: 0
  };

  function renderPomo(c) {
    c.innerHTML = '';
    /* 今天日期变了就重置统计 */
    if (db.pomo.date !== todayStr()) {
      db.pomo = { count: 0, minutes: 0, date: todayStr() };
      A.persist();
    }

    var head = el('div', 'view-head');
    head.innerHTML = '<h1>番茄钟</h1><span class="sub">先专注 25 分钟，再休息一下</span>';
    c.appendChild(head);

    var wrap = el('div', 'pomo-wrap');

    var mainCard = el('div', 'card pomo-main');
    mainCard.innerHTML =
      '<div class="pomo-tabs" id="pomoTabs">' +
      Object.keys(MODES).map(function (k) {
        return '<button data-mode="' + k + '" class="' + (pomo.mode === k ? 'on' : '') + '">' + MODES[k].label + '</button>';
      }).join('') + '</div>' +
      '<div class="pomo-ring">' +
      '<svg viewBox="0 0 260 260"><circle cx="130" cy="130" r="112" fill="none" stroke="rgba(40,60,100,0.09)" stroke-width="7"/>' +
      '<circle id="pomoArc" cx="130" cy="130" r="112" fill="none" stroke="' + MODES[pomo.mode].color + '" stroke-width="7" stroke-linecap="round" ' +
      'stroke-dasharray="703.7" stroke-dashoffset="0" transform="rotate(-90 130 130)"/></svg>' +
      '<div class="pomo-time"><span id="pomoTime">25:00</span><small id="pomoState">准备开始</small></div></div>' +
      '<div class="pomo-ctrl">' +
      '<button class="btn ghost" id="pomoReset">重置</button>' +
      '<button class="btn primary" id="pomoStart">开始</button>' +
      '<button class="btn ghost" id="pomoSkip">跳过</button></div>' +
      '<div class="pomo-noise"><button class="btn ghost" id="pomoNoise">背景音 · 关</button>' +
      '<span class="nlab">雨声白噪音，帮你更快进入状态</span></div>' +
      '<div class="pomo-round" id="pomoRound">第 0 / 4 轮</div><div class="pomo-dots" id="pomoDots"></div>';

    var sideCard = el('div', 'card');
    sideCard.innerHTML =
      '<div class="pomo-stat"><div class="big" id="pomoCount">0</div><div class="lab">今天的番茄数</div></div>' +
      '<div style="height:18px;"></div>' +
      '<div class="pomo-stat"><div class="big" id="pomoMin">0</div><div class="lab">专注分钟</div></div>' +
      '<div style="margin-top:18px;border-top:1px solid var(--line);padding-top:14px;font-size:11.5px;color:var(--dim);line-height:2;">' +
      '专注 25 分钟<br>短休息 5 分钟<br>长休息 15 分钟<br>完成 4 轮后长休息一次</div>' +
      '<div class="pomo-tips"><div class="tip-t">小 贴 士</div>' +
      '<div class="tip-i">一次只做一件事，25 分钟专心做完</div>' +
      '<div class="tip-i">做完 4 轮再长休息，别硬撑</div>' +
      '<div class="tip-i">休息时站起来走两步，眼睛也歇一下</div></div>';

    wrap.appendChild(mainCard);
    wrap.appendChild(sideCard);
    c.appendChild(wrap);

    if (window.__pomoTimer) clearInterval(window.__pomoTimer);
    if (pomo.running) startTick();

    var st0 = $('#pomoStart');
    if (st0) st0.textContent = pomo.running ? '暂停' : (pomo.left < pomo.total ? '继续' : '开始');
    var stt0 = $('#pomoState');
    if (stt0 && pomo.running) stt0.textContent = MODES[pomo.mode].label + '中';

    paintPomo();

    $$('#pomoTabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        setMode(b.dataset.mode);
      });
    });

    $('#pomoStart').addEventListener('click', function () {
      if (pomo.running) {
        pomo.running = false;
        clearInterval(window.__pomoTimer);
        $('#pomoStart').textContent = '继续';
        $('#pomoState').textContent = '已暂停';
      } else {
        pomo.running = true;
        $('#pomoStart').textContent = '暂停';
        $('#pomoState').textContent = MODES[pomo.mode].label + '中';
        startTick();
      }
      paintPomo();
    });

    $('#pomoReset').addEventListener('click', function () {
      pomo.running = false;
      clearInterval(window.__pomoTimer);
      pomo.left = MODES[pomo.mode].min * 60;
      pomo.total = pomo.left;
      $('#pomoStart').textContent = '开始';
      $('#pomoState').textContent = '准备开始';
      paintPomo();
    });

    $('#pomoSkip').addEventListener('click', function () {
      pomo.running = false;
      clearInterval(window.__pomoTimer);
      nextMode();
    });

    $('#pomoNoise').addEventListener('click', function () {
      toggleNoise($('#pomoNoise'));
    });

    var nb = $('#pomoNoise');
    if (nb) nb.textContent = noise.on ? '背景音 · 开' : '背景音 · 关';
  }

  /* 白噪音（雨声感），不依赖任何外部音频文件 */
  var noise = { on: false, ctx: null, src: null };

  function toggleNoise(btn) {
    try {
      if (noise.on) {
        noise.src.stop();
        noise.ctx.close();
        noise.on = false;
        if (btn) btn.textContent = '背景音 · 关';
        return;
      }
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 4), ctx.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < data.length; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      var src = ctx.createBufferSource();
      var gain = ctx.createGain();
      gain.gain.value = 0.16;
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      noise.on = true;
      noise.ctx = ctx;
      noise.src = src;
      if (btn) btn.textContent = '背景音 · 开';
    } catch (e) { /* 忽略 */ }
  }

  function setMode(m) {
    pomo.mode = m;
    pomo.running = false;
    if (window.__pomoTimer) clearInterval(window.__pomoTimer);
    pomo.left = MODES[m].min * 60;
    pomo.total = pomo.left;

    $$('#pomoTabs button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.mode === m);
    });

    var arc = $('#pomoArc');
    if (arc) arc.setAttribute('stroke', MODES[m].color);
    var st = $('#pomoStart');
    if (st) st.textContent = '开始';
    var s = $('#pomoState');
    if (s) s.textContent = '准备开始';
    paintPomo();
  }

  function startTick() {
    if (window.__pomoTimer) clearInterval(window.__pomoTimer);
    window.__pomoTimer = setInterval(function () {
      pomo.left -= 1;
      if (pomo.left <= 0) {
        clearInterval(window.__pomoTimer);
        pomo.running = false;
        if (pomo.mode === 'focus') {
          db.pomo.count += 1;
          db.pomo.minutes += MODES.focus.min;
          pomo.round += 1;
          A.persist();
        }
        beep();
        nextMode();
        return;
      }
      paintPomo();
    }, 1000);
  }

  function nextMode() {
    var next;
    if (pomo.mode === 'focus') {
      next = (pomo.round > 0 && pomo.round % 4 === 0) ? 'long' : 'short';
    } else {
      next = 'focus';
      if (pomo.mode === 'long') pomo.round = 0; /* 长休息结束，轮次重来 */
    }
    setMode(next);
    paintPomo();
  }

  function paintPomo() {
    var timeEl = $('#pomoTime');
    if (!timeEl) return;
    var mm = Math.floor(pomo.left / 60);
    var ss = pomo.left % 60;
    timeEl.textContent = pad(mm) + ':' + pad(ss);

    var arc = $('#pomoArc');
    var pct = pomo.total ? (pomo.left / pomo.total) : 1;
    if (arc) arc.setAttribute('stroke-dashoffset', String(703.7 * (1 - pct)));

    var r = $('#pomoRound');
    if (r) r.textContent = '第 ' + Math.min(pomo.round, 4) + ' / 4 轮';
    var dots = $('#pomoDots');
    if (dots) {
      var n = Math.min(pomo.round, 4);
      var html = '';
      for (var i = 0; i < 4; i++) html += '<i class="' + (i < n ? 'on' : '') + '"></i>';
      dots.innerHTML = html;
    }
    var cnt = $('#pomoCount');
    if (cnt) cnt.textContent = String(db.pomo.count);
    var mn = $('#pomoMin');
    if (mn) mn.textContent = String(db.pomo.minutes);
  }

  function beep() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880;
      g.gain.value = 0.12;
      o.start();
      setTimeout(function () { o.stop(); ctx.close(); }, 600);
    } catch (e) { /* 忽略 */ }
  }

  /* ==================== 注册 ==================== */

  A.views.calendar = function (c) { renderCalendar(c); };
  A.views.habit = function (c) { renderHabit(c); };
  A.views.course = function (c) { renderCourse(c); };
  A.views.pomo = function (c) { renderPomo(c); };
})();

