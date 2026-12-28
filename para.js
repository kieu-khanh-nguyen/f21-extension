// para.js — Luyện từng đoạn.
// Bên trái MỖI đoạn (tiêu đề, giới thiệu, từng đoạn bài) có: số thứ tự, nút ▶ (nghe một lần),
// nút ⟳ (lặp liên tục) và một thanh dọc bám sát chiều cao đoạn chữ (đồng thời là thanh tiến độ).
// Mỗi đoạn tự tạo âm thanh riêng qua STTTS.fetchAudio (giọng theo Bước 2 — dùng được cả khi
// panel phải đang đóng), đã tạo rồi thì lần sau phát lại ngay. Thanh điều khiển cố định ở đáy
// panel trái: ⏮ ⏭ chuyển đoạn (giữ nguyên chế độ lặp), ⏸/▶, bật/tắt lặp, tốc độ
// 0.5–1.25×, ô "Nghỉ giữa các lần lặp" (nhại theo), tick "Tự sang đoạn kế".
// Khi phát/lặp: câu đang đọc được tô vàng, bài tự cuộn theo. Sửa chữ trong bài → nút tự dời
// theo (đoạn đang phát bị sửa thì dừng). Nghe đoạn thì "Luyện cả bài" tự dừng và ngược lại.
(() => {
  'use strict';
  const paneL = document.getElementById('pane-l');
  const art = document.getElementById('art');
  if (!paneL || !art) return;

  const SPEEDS = [[0.5, '0.5×'], [0.75, '0.75×'], [0.9, '0.9×'], [1, '1×'], [1.25, '1.25×']];
  const LS_KEY = 'st_para_cfg';
  const TTS_KEY = 'st_tts_cfg';

  let units = [];            // { el, text, num, sents: [{ t, from, to }] } — num đánh 1,2,3… liên tục
  let cur = -1;              // đoạn đang phát / đang chọn
  let mode = 'once';         // 'once' | 'loop'
  let playing = false;
  let speed = 1, gapMs = 800, autoNext = false;
  let loopTimer = null, curSent = '', scanTimer = null;
  const cache = new Map();   // voice|rate|pitch|text -> Promise<url>

  // ── Giọng đọc theo Bước 2 (STTTS); dự phòng đọc storage nếu tts.js chưa sẵn sàng ──
  let stCfg = null;
  try { chrome.storage.local.get(TTS_KEY).then(r => { stCfg = r[TTS_KEY] || null; }); } catch {}
  function cfg() {
    if (window.STTTS && STTTS.cfg) return STTTS.cfg();
    const o = stCfg || {};
    return {
      voice: (o['t-voice'] === '__custom' && o['t-vcustom']) ? o['t-vcustom'] : (o['t-voice'] || 'en-US-AriaNeural'),
      rate: o['t-rate'] || '0', pitch: o['t-pitch'] || '0',
    };
  }
  function fetchParaAudio(text) {
    const c = cfg();
    const key = [c.voice, c.rate, c.pitch, text].join('|');
    if (!cache.has(key)) {
      let p;
      if (window.STTTS && STTTS.fetchAudio) {
        p = STTTS.fetchAudio(text);
      } else {
        const base = 'https://still-haze-1310.nguyenhuuduc1551994.workers.dev';
        p = fetch(`${base}/?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(c.voice)}&rate=${c.rate}&pitch=${c.pitch}`)
          .then(async r => {
            if (!r.ok) throw new Error('Worker lỗi ' + r.status);
            return URL.createObjectURL(await r.blob());
          });
      }
      cache.set(key, p.catch(e => { cache.delete(key); throw e; }));
      if (cache.size > 150) {
        const k0 = cache.keys().next().value;
        cache.get(k0).then(u => { try { URL.revokeObjectURL(u); } catch {} }).catch(() => {});
        cache.delete(k0);
      }
    }
    return cache.get(key);
  }

  // ── Tách câu trong đoạn (dùng chung hàm split của tts.js để khớp ranh giới) ──
  function splitSents(text) {
    const ss = (window.STTTS && STTTS.split) ? STTTS.split(text)
      : text.split(/(?<=[.!?…]["”’')\]]*)\s+/).map(s => s.trim()).filter(Boolean);
    let off = 0;
    return ss.map(s => { const from = off; off += s.length + 1; return { t: s, from, to: off - 1 }; });
  }

  // ── Audio dùng chung cho mọi đoạn ──
  const A = new Audio();
  A.preservesPitch = true;

  function statusLine() {
    return `${cur + 1}/${units.length} đoạn · ${speed}×` + (mode === 'loop' ? ' · ⟳ lặp' : '');
  }
  function info(t) { if (barEl) barEl.querySelector('#pb-msg').textContent = t || ''; }

  function setActive(i) {
    units.forEach((u, k) => u.el.classList.toggle('para-on', k === i));
  }
  function scrollToUnit(u) {
    const rc = u.el.getBoundingClientRect(), pr = paneL.getBoundingClientRect();
    if (rc.top < pr.top + 70 || rc.bottom > pr.bottom - 70)
      paneL.scrollBy({ top: rc.top - pr.top - pr.height * 0.25, behavior: 'smooth' });
  }

  function playUnit(i, m) {
    const u = units[i];
    if (!u) return;
    clearTimeout(loopTimer);
    if (m) mode = m;
    cur = i;
    setActive(i);
    scrollToUnit(u);
    if (window.STHL) STHL.reset();
    curSent = '';
    units.forEach(x => { const tr = x.el.querySelector('.pc-track i'); if (tr) tr.style.height = '0%'; });
    info(`⏳ Đoạn ${u.num}…`);
    paintBar();
    A.playbackRate = speed;
    fetchParaAudio(u.text).then(url => {
      if (cur !== i) return;
      A.src = url;
      A.currentTime = 0;
      return A.play();
    }).then(() => info(statusLine()))
      .catch(e => { if (cur === i) info('⚠ ' + ((e && e.message) || e)); });
  }

  function stop(clearHL) {
    clearTimeout(loopTimer);
    curSent = '';
    if (!A.paused) A.pause();
    playing = false;
    units.forEach(u => { const tr = u.el.querySelector('.pc-track i'); if (tr) tr.style.height = '0%'; });
    if (clearHL !== false && window.STHL) STHL.clear();
    setActive(cur);
    paintBar();
  }
  // practice.js gọi hàm này khi "Luyện cả bài" bắt đầu phát
  window.STPara = { stop };

  function togglePlay() {
    if (playing) { A.pause(); return; }
    if (cur >= 0 && A.src && units[cur]) { A.play().catch(() => {}); return; }
    playUnit(cur >= 0 ? cur : 0, 'once');
  }

  // ⏮ / ⏭ — chuyển đoạn, giữ nguyên chế độ lặp
  function step(d) {
    if (!units.length) return;
    const i = cur < 0 ? (d > 0 ? 0 : units.length - 1) : (cur + d + units.length) % units.length;
    playUnit(i, mode);
  }

  A.addEventListener('play', () => {
    playing = true;
    paintBar();
    info(statusLine());
    try { if (window.STPractice && STPractice.pause) STPractice.pause(); } catch {}  // không phát chồng cả bài
  });
  A.addEventListener('pause', () => { playing = false; paintBar(); });
  A.addEventListener('ended', () => {
    playing = false;
    paintBar();
    if (mode === 'loop' && cur >= 0) {
      loopTimer = setTimeout(() => {
        if (cur >= 0 && units[cur]) { A.currentTime = 0; A.play().catch(() => {}); }
      }, Math.max(0, gapMs));
    } else if (autoNext && cur + 1 < units.length) {
      playUnit(cur + 1, 'once');
    } else {
      if (window.STHL) STHL.clear();
      info('Đã phát xong — bấm ⏭ để sang đoạn kế');
    }
  });
  A.addEventListener('timeupdate', paintProgress);

  // Thanh dọc = tiến độ; câu đang đọc (theo tỉ lệ ký tự) được tô vàng
  function paintProgress() {
    const u = units[cur];
    if (!u) return;
    const tr = u.el.querySelector('.pc-track i');
    const dur = A.duration || 0;
    const f = dur ? Math.min(1, A.currentTime / dur) : 0;
    if (tr) tr.style.height = (f * 100).toFixed(1) + '%';
    if (!u.sents.length) return;
    const chars = Math.max(1, u.text.length);
    const pos = Math.min(chars - 1, f * chars);
    let s = u.sents[u.sents.length - 1];
    for (const x of u.sents) { if (pos >= x.from && pos <= x.to) { s = x; break; } }
    if (s && s.t !== curSent) {
      curSent = s.t;
      if (window.STHL) STHL.show(s.t);
    }
  }

  // ── Quét các đoạn & dựng nút ▶/⟳ + thanh dọc ──
  function scan() {
    const prevText = cur >= 0 && units[cur] ? units[cur].text : null;
    units.forEach(u => { u.el.classList.remove('para-on'); u.el.querySelector('.para-ctl')?.remove(); });
    const els = [];
    ['art-title', 'art-desc'].forEach(id => {
      const el = document.getElementById(id);
      const x = (el && el.innerText || '').replace(/\r/g, '').trim();
      if (x) els.push({ el, text: x });
    });
    document.querySelectorAll('#body .pp').forEach(el => {
      const x = (el.innerText || '').replace(/\r/g, '').trim();
      if (x) els.push({ el, text: x });
    });
    units = els.map((x, i) => ({ el: x.el, text: x.text, num: i + 1, sents: splitSents(x.text) }));
    renderControls();
    if (prevText != null && (!units[cur] || units[cur].text !== prevText)) stop(false);
    if (cur >= units.length) cur = units.length - 1;
    setActive(cur);
  }

  function renderControls() {
    units.forEach((u, i) => {
      const c = document.createElement('div');
      c.className = 'para-ctl';
      c.setAttribute('contenteditable', 'false');   // nút không bị cuốn vào vùng sửa chữ
      c.innerHTML =
        `<span class="pc-num" title="Đoạn ${u.num}">${u.num}</span>` +
        `<button class="pc-play" title="Nghe đoạn này một lần">▶</button>` +
        `<button class="pc-loop" title="Lặp liên tục đoạn này">⟳</button>` +
        `<div class="pc-track" title="Tiến độ"><i></i></div>`;
      c.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
      const pb = c.querySelector('.pc-play'), lb = c.querySelector('.pc-loop');
      pb.onclick = () => {
        if (cur === i && playing && mode === 'once') { A.pause(); return; }
        if (cur === i && !playing && A.src) { mode = 'once'; A.play().catch(() => {}); return; }
        playUnit(i, 'once');
      };
      lb.onclick = () => {
        if (cur === i && mode === 'loop') {
          mode = 'once';
          info('Đã tắt lặp — đoạn này nghe hết rồi dừng');
          paintBar();
          return;
        }
        playUnit(i, 'loop');
      };
      u.el.appendChild(c);
    });
    paintBar();
  }

  // ── Thanh điều khiển cố định ở đáy panel trái ──
  let barEl = null;
  function buildBar() {
    barEl = document.createElement('div');
    barEl.id = 'para-bar';
    barEl.className = 'para-bar';
    barEl.innerHTML = `
      <button id="pb-prev" title="Đoạn trước (giữ nguyên chế độ lặp)">⏮</button>
      <button id="pb-play" title="Phát / tạm dừng đoạn đang chọn">▶</button>
      <button id="pb-next" title="Đoạn kế (giữ nguyên chế độ lặp)">⏭</button>
      <button id="pb-loop" title="Bật / tắt lặp cho đoạn đang chọn">⟳ Lặp</button>
      <span class="pb-speeds" id="pb-speeds"></span>
      <label title="Khoảng nghỉ giữa các lần lặp — dùng để nhại theo (shadowing)">Nghỉ giữa các lần lặp
        <input id="pb-gap" type="number" min="0" step="100" value="800"> ms</label>
      <label title="Nghe xong một đoạn (không lặp) thì tự sang đoạn kế"><input id="pb-auto" type="checkbox"> Tự sang đoạn kế</label>
      <span id="pb-info" class="pb-info"></span>
      <span id="pb-msg" class="pb-msg"></span>`;
    paneL.appendChild(barEl);
    const $ = id => barEl.querySelector('#' + id);
    SPEEDS.forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l; b.dataset.v = v; b.className = 'pb-sp';
      b.title = 'Tốc độ ' + l;
      b.onclick = () => { speed = v; A.playbackRate = v; paintBar(); saveCfg(); };
      $('pb-speeds').appendChild(b);
    });
    $('pb-prev').onclick = () => step(-1);
    $('pb-next').onclick = () => step(1);
    $('pb-play').onclick = togglePlay;
    $('pb-loop').onclick = () => {
      if (cur < 0) { if (units.length) playUnit(0, 'loop'); return; }
      if (mode === 'loop') { mode = 'once'; info('Đã tắt lặp'); paintBar(); }
      else playUnit(cur, 'loop');
    };
    $('pb-gap').oninput = () => { gapMs = Math.max(0, parseInt($('pb-gap').value) || 0); saveCfg(); };
    $('pb-auto').onchange = () => { autoNext = $('pb-auto').checked; saveCfg(); };
  }

  function paintBar() {
    if (!barEl) return;
    barEl.querySelector('#pb-play').textContent = playing ? '⏸' : '▶';
    barEl.querySelector('#pb-loop').classList.toggle('on', mode === 'loop');
    barEl.querySelectorAll('.pb-sp').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.v - speed) < 1e-6));
    const n = units.length;
    barEl.querySelector('#pb-info').textContent = n ? `${cur >= 0 ? cur + 1 : '–'}/${n} đoạn · ${speed}×${mode === 'loop' ? ' · ⟳' : ''}` : '';
  }

  // ── Lưu / đọc cài đặt (tốc độ, nghỉ, tự sang) ──
  function saveCfg() {
    try { chrome.storage.local.set({ [LS_KEY]: { speed, gap: gapMs, auto: autoNext } }); } catch {}
  }
  (async () => {
    try {
      const r = await chrome.storage.local.get(LS_KEY);
      const c = r[LS_KEY];
      if (c) {
        speed = SPEEDS.some(([v]) => v === c.speed) ? c.speed : 1;
        gapMs = c.gap == null ? 800 : Math.max(0, c.gap);
        autoNext = !!c.auto;
      }
    } catch {}
    A.playbackRate = speed;
    barEl.querySelector('#pb-gap').value = gapMs;
    barEl.querySelector('#pb-auto').checked = autoNext;
    paintBar();
  })();

  // ── Sửa chữ trong bài → nút tự dời theo (đoạn đang phát bị sửa thì dừng) ──
  art.addEventListener('input', () => {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 350);
  });

  buildBar();
  scan();
})();