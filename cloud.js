/* 小满 · 云端同步（Supabase）
   未登录时一切走本地 localStorage，登录后把 7 份数据 upsert 到云表 public.records，
   换一台设备（或 Web 版）登录同一账号即可拉回。 */

window.Cloud = (function () {
  'use strict';

  var SURL = 'https://kwfyvellpnrxpfjsjvhy.supabase.co';
  var SKEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3Znl2ZWxscG5yeHBmanNqdmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyOTMxNjAsImV4cCI6MjExMTg2OTE2MH0.jh4XrGRA7xBZD2TIi7SEV0WW28yHrj_RrkK9B7GVnQ0';
  var KEYS = ['todos', 'habits', 'courses', 'sites', 'days', 'note', 'pomo'];

  var sb = null;
  var user = null;
  var timer = null;
  var syncing = false;
  var lastSync = 0;
  var pulling = false;

  function client() {
    if (!sb && window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(SURL, SKEY, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'xiaoman.auth' }
      });
    }
    return sb;
  }

  /* ---------------- 顶栏按钮 ---------------- */
  function badge(txt, cls) {
    var b = document.getElementById('btnCloud');
    if (!b) return;
    b.textContent = txt;
    b.className = 'cloud-btn' + (cls ? ' ' + cls : '');
    b.title = '云端同步（Supabase）';
  }

  function refresh() {
    if (user) {
      var t = lastSync ? new Date(lastSync).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';
      badge(syncing ? '同步中…' : (t ? '已同步 ' + t : '已登录'), syncing ? 'busy' : 'ok');
    } else {
      badge('登录同步', '');
    }
  }

  /* ---------------- 面板 ---------------- */
  var panel = null;

  function closePanel() {
    if (panel) { panel.remove(); panel = null; }
  }

  function hint(msg, isErr) {
    if (!panel) return;
    var n = panel.querySelector('.cloud-hint');
    if (!n) return;
    n.textContent = msg || '';
    n.className = 'cloud-hint' + (isErr ? ' err' : '');
  }

  function openPanel() {
    closePanel();
    panel = document.createElement('div');
    panel.className = 'cloud-panel';

    if (user) {
      panel.innerHTML =
        '<div class="cloud-card">' +
        '  <div class="cloud-top"><h4>云同步</h4><button class="cloud-x">×</button></div>' +
        '  <div class="cloud-mail">' + user.email + '</div>' +
        '  <div class="cloud-state">' + (lastSync ? '上次同步 ' + new Date(lastSync).toLocaleString('zh-CN') : '尚未同步') + '</div>' +
        '  <div class="cloud-acts">' +
        '    <button class="btn primary" data-act="push">立即同步</button>' +
        '    <button class="btn ghost" data-act="out">退出登录</button>' +
        '  </div>' +
        '  <div class="cloud-hint"></div>' +
        '</div>';
    } else {
      panel.innerHTML =
        '<div class="cloud-card">' +
        '  <div class="cloud-top"><h4>登录云同步</h4><button class="cloud-x">×</button></div>' +
        '  <p class="cloud-sub">不登录也能正常用，数据只存在这台电脑；登录后换设备、换浏览器都能接着用。</p>' +
        '  <input class="cloud-in" data-k="email" type="email" placeholder="邮箱">' +
        '  <input class="cloud-in" data-k="pass" type="password" placeholder="密码（至少 6 位）">' +
        '  <div class="cloud-acts">' +
        '    <button class="btn primary" data-act="in">登录</button>' +
        '    <button class="btn ghost" data-act="up">注册</button>' +
        '  </div>' +
        '  <div class="cloud-demo">演示账号 <b>xiaoman.demo@163.com</b> / <b>xiaoman123</b>' +
        '    <button class="cloud-fill" type="button">一键填入</button></div>' +
        '  <div class="cloud-hint"></div>' +
        '</div>';
    }

    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) { if (e.target === panel) closePanel(); });
    panel.querySelector('.cloud-x').addEventListener('click', closePanel);

    panel.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () { doAct(b.dataset.act, b); });
    });

    var fill = panel.querySelector('.cloud-fill');
    if (fill) {
      fill.addEventListener('click', function () {
        var e = panel.querySelector('[data-k="email"]');
        var p = panel.querySelector('[data-k="pass"]');
        if (e) e.value = 'xiaoman.demo@163.com';
        if (p) p.value = 'xiaoman123';
        hint('已填入演示账号，直接点登录');
      });
    }
  }

  function val(k) {
    var i = panel && panel.querySelector('[data-k="' + k + '"]');
    return i ? i.value.trim() : '';
  }

  function doAct(act, btn) {
    if (act === 'out') { signOut(); return; }
    if (act === 'push') { push(true); return; }

    var email = val('email');
    var pass = val('pass');
    if (!email || !pass) { hint('邮箱和密码都要填', true); return; }
    if (pass.length < 6) { hint('密码至少 6 位', true); return; }

    btn.disabled = true;
    hint(act === 'in' ? '正在登录…' : '正在注册…');

    var p = act === 'in'
      ? client().auth.signInWithPassword({ email: email, password: pass })
      : client().auth.signUp({ email: email, password: pass });

    p.then(function (r) {
      btn.disabled = false;
      if (r.error) { hint(r.error.message, true); return; }
      if (act === 'up' && (!r.data || !r.data.session)) {
        hint('注册成功，去邮箱点确认链接，再回来登录', false);
        return;
      }
      var u = r.data && (r.data.user || (r.data.session && r.data.session.user));
      if (!u) { hint('登录失败，请重试', true); return; }
      user = { id: u.id, email: u.email };
      closePanel();
      pull(true);
    }).catch(function (e) {
      btn.disabled = false;
      hint('连不上服务器：' + (e && e.message ? e.message : '网络问题'), true);
    });
  }

  /* ---------------- 数据 ---------------- */
  function take(row) {
    var db = window.App && window.App.db;
    if (!db) return false;
    var k = row.key;
    if (KEYS.indexOf(k) < 0) return false;
    var v = row.payload;
    try { if (typeof v === 'string' && k !== 'note') v = JSON.parse(v); } catch (e) { }
    if (k === 'sites' || k === 'todos' || k === 'habits' || k === 'courses' || k === 'days') {
      if (!Array.isArray(v)) return false;
    }
    db[k] = v;
    return true;
  }

  /* 从云端拉取；hasData 为 true 时用云端覆盖本地 */
  function pull(showTip) {
    if (!user || pulling) return;
    pulling = true;
    syncing = true; refresh();

    client().from('records').select('key,payload').eq('user_id', user.id)
      .then(function (r) {
        if (r.error) throw r.error;
        var rows = r.data || [];
        if (rows.length) {
          var n = 0;
          rows.forEach(function (row) { if (take(row)) n++; });
          window.App.persist();
          window.App.render();
          if (showTip) hint('已从云端恢复 ' + n + ' 份数据');
        } else {
          push(false);
        }
        lastSync = Date.now();
      })
      .catch(function () {
        if (showTip) hint('拉取失败，先继续用本地数据', true);
      })
      .then(function () {
        pulling = false; syncing = false; refresh();
      });
  }

  function push(tip) {
    if (!user) return;
    var db = window.App.db;
    var rows = KEYS.map(function (k) {
      return { user_id: user.id, key: k, payload: db[k] };
    });
    syncing = true; refresh();

    client().from('records').upsert(rows, { onConflict: 'user_id,key' })
      .then(function (r) {
        if (r.error) throw r.error;
        lastSync = Date.now();
        if (tip) hint('已同步到云端 ' + rows.length + ' 份数据');
      })
      .catch(function () {
        if (tip) hint('同步失败，本地数据没丢', true);
      })
      .then(function () {
        syncing = false; refresh();
      });
  }

  /* 本地每次保存后调用，防抖 900ms 推一次 */
  function touch() {
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(function () { push(false); }, 900);
  }

  function signOut() {
    user = null;
    lastSync = 0;
    client().auth.signOut().then(function () { }).catch(function () { });
    closePanel();
    refresh();
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    if (!client()) { badge('离线可用', ''); return; }

    var b = document.getElementById('btnCloud');
    if (b) b.addEventListener('click', openPanel);

    client().auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      if (s && s.user) {
        user = { id: s.user.id, email: s.user.email };
        pull(false);
      } else {
        refresh();
      }
    });

    client().auth.onAuthStateChange(function (evt, session) {
      if (session && session.user) {
        user = { id: session.user.id, email: session.user.email };
        refresh();
      } else if (evt === 'SIGNED_OUT') {
        user = null; lastSync = 0; refresh();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { touch: touch, push: push, pull: pull, openPanel: openPanel };
})();
