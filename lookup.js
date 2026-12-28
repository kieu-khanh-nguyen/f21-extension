// lookup.js — Tool "Tra nhanh": bật lên rồi bôi đen chữ trên bất kỳ trang nào
// → hộp nhỏ kiểu XP hiện IPA (tiếng Anh) + bản dịch. Bật/tắt bằng popup hoặc Alt+Shift+D.
(() => {
  'use strict';
  if (window.__shadowTubeLookupLoaded) return;
  window.__shadowTubeLookupLoaded = true;

  const LANGS = [
    ['vi', '🇻🇳 Tiếng Việt'], ['en', '🇺🇸 English'], ['zh', '🇨🇳 中文'], ['ja', '🇯🇵 日本語'],
    ['ko', '🇰🇷 한국어'], ['fr', '🇫🇷 Français'], ['de', '🇩🇪 Deutsch'], ['es', '🇪🇸 Español'],
  ];
  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; color: #0F172A; }
    .win { position: fixed; z-index: 2147483647; width: 380px; max-width: 94vw; background: #fff;
      border: 1px solid #E2E8F0; border-radius: 14px; box-shadow: 0 10px 30px rgba(15,23,42,.18), 0 2px 6px rgba(15,23,42,.08); overflow: hidden; padding-bottom: 2px; }
    .bar { display: flex; align-items: center; justify-content: space-between; height: 40px; margin: 0 0 10px; padding: 0 8px 0 14px;
      background: #fff; border-bottom: 1px solid #E2E8F0; cursor: move; user-select: none; }
    .title { color: #0F172A; font-weight: 700; font-size: 13px; }
    .ctl { display: flex; gap: 6px; align-items: center; }
    select { background: #fff; border: 1px solid #CBD5E1; border-radius: 6px; padding: 4px 6px; font-size: 12px; cursor: pointer; }
    select:focus-visible, button:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(37,99,235,.35); }
    .x { width: 28px; height: 28px; padding: 0; cursor: pointer; border: none; border-radius: 8px; color: #475569; font-weight: 600; font-size: 14px; background: transparent; }
    .x:hover { background: #FEE2E2; color: #B91C1C; }
    .src { margin: 0 14px 8px; padding: 8px 10px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; color: #334155; line-height: 1.55; max-height: 80px; overflow: auto; }
    .ipa { margin: 0 14px 8px; padding: 6px 10px; border: 1px solid #E2E8F0; border-radius: 8px; background: #fff; line-height: 1.55; max-height: 110px; overflow: auto; }
    .ipa:empty { display: none; }
    .res { margin: 0 14px 12px; padding: 8px 10px; border: 1px solid #E2E8F0; border-radius: 8px; min-height: 36px; line-height: 1.6; max-height: 320px; overflow: auto; background: #fff; }
    .toast { position: fixed; z-index: 2147483647; right: 16px; bottom: 16px; padding: 8px 14px; background: #0F172A; color: #fff; border-radius: 8px; box-shadow: 0 8px 24px rgba(15,23,42,.3); }
    ::selection { background: #1D4ED8; color: #fff; }
    .ipa-row { display: flex; align-items: center; gap: 8px; line-height: 1.7; }
    .ipa-flag { flex-shrink: 0; min-width: 42px; font-weight: 600; font-size: 12px; color: #334155; }
    .ipa-txt { flex: 1; font-size: 14px; color: #1E3A8A; word-break: break-word; }
    .ipa-none { color: #475569; }
    .spk { flex-shrink: 0; width: 26px; height: 26px; padding: 0; cursor: pointer; font-size: 12px; background: #fff; border: 1px solid #CBD5E1; border-radius: 6px; }
    .spk:hover { background: #F1F5F9; }
    .dir { display: inline-block; margin-bottom: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600; color: #1E3A8A; background: #DBEAFE; border-radius: 999px; }
    .tr-main { font-size: 16px; font-weight: 600; line-height: 1.5; margin-bottom: 4px; word-break: break-word; color: #0F172A; }
    .grp { margin-top: 10px; padding-top: 8px; border-top: 1px solid #E2E8F0; }
    .pos { display: inline-block; margin-right: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600; color: #1E3A8A; background: #DBEAFE; border-radius: 999px; }
    .words { display: inline; font-size: 14px; line-height: 1.7; }
    .head { margin: 4px 0 4px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
    .head-w { font-size: 15px; font-weight: 700; }
    .head .ipa-txt { flex: 0 1 auto; font-size: 13px; }
    .head .ipa-flag { min-width: 0; }
    .def { margin: 6px 0 0 4px; padding: 2px 0 2px 10px; border-left: 2px solid #CBD5E1; }
    .def-en { color: #0F172A; line-height: 1.5; }
    .def-tr { color: #1E3A8A; line-height: 1.5; margin-top: 2px; }
    .def-ex { color: #475569; font-size: 12px; line-height: 1.45; margin-top: 3px; font-style: italic; }
    .tr-line { display: flex; align-items: flex-start; gap: 6px; }
    .tr-line .tr-main { flex: 1; }
    .rel { margin: 8px 0 0 4px; line-height: 2; }
    .rel-l { display: inline-block; margin-right: 6px; font-size: 11px; font-weight: 600; color: #475569; text-transform: uppercase; letter-spacing: .03em; }
    .chip { display: inline-block; margin: 0 4px 3px 0; padding: 1px 9px; font-size: 12.5px; cursor: pointer; border-radius: 999px; border: 1px solid #BFDBFE; background: #EFF6FF; color: #1E3A8A; transition: background-color .15s, color .15s; }
    .chip:hover { background: #2563EB; color: #fff; border-color: #2563EB; }
    .chip.ant { border-color: #FECACA; background: #FEF2F2; color: #7F1D1D; }
    .chip.ant:hover { background: #B91C1C; color: #fff; border-color: #B91C1C; }
  `;


  const SPEAK_VOICE = {
    'en-US': 'en-US-AriaNeural', 'en-GB': 'en-GB-SoniaNeural', 'vi-VN': 'vi-VN-HoaiMyNeural', 'zh-CN': 'zh-CN-XiaoxiaoNeural',
    'ja-JP': 'ja-JP-NanamiNeural', 'ko-KR': 'ko-KR-SunHiNeural', 'fr-FR': 'fr-FR-DeniseNeural', 'de-DE': 'de-DE-KatjaNeural', 'es-ES': 'es-ES-ElviraNeural',
  };
  const LANG_CODE = { en: 'en-US', vi: 'vi-VN', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };
  const audioCache = new Map();
  let curAudio = null;
  async function speakText(t, l) {
    try { speechSynthesis.cancel(); } catch {}
    if (curAudio) { try { curAudio.pause(); } catch {} curAudio = null; }
    const voice = SPEAK_VOICE[l];
    if (voice) {
      try {
        const key = voice + '|' + t;
        let b64 = audioCache.get(key);
        if (!b64) {
          const r = await chrome.runtime.sendMessage({ type: 'TTS_FETCH', text: t, voice });
          if (r && r.ok) { b64 = r.b64; audioCache.set(key, b64); if (audioCache.size > 100) audioCache.delete(audioCache.keys().next().value); }
        }
        if (b64) { const a = new Audio('data:audio/mpeg;base64,' + b64); curAudio = a; await a.play(); return; }
      } catch {}
    }
    try { const u = new SpeechSynthesisUtterance(t); u.lang = l; speechSynthesis.speak(u); } catch {}
  }

  let on = false;
  let host = null, root = null, winEl = null, toastTimer = null, reqId = 0;
  let lang = 'vi';
  try { chrome.storage.local.get('st_lang').then(r => { if (r && r.st_lang) lang = r.st_lang; }); } catch {}

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.id = 'shadowtube-lookup-host';
    root = host.attachShadow({ mode: 'closed' });
    const st = document.createElement('style');
    st.textContent = CSS;
    root.appendChild(st);
    document.documentElement.appendChild(host);
  }

  function toast(msg) {
    ensureHost();
    root.querySelector('.toast')?.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    root.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 2200);
  }

  function closeWin() { if (winEl) { winEl.remove(); winEl = null; } reqId++; }

  async function showBox(text, rect) {
    ensureHost();
    closeWin();
    const id = ++reqId;
    const w = document.createElement('div');
    w.className = 'win';

    const bar = document.createElement('div');
    bar.className = 'bar';
    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = '🔎 Tra nhanh';
    const ctl = document.createElement('div');
    ctl.className = 'ctl';
    const sel = document.createElement('select');
    LANGS.forEach(([c, l]) => { const o = document.createElement('option'); o.value = c; o.textContent = l; if (c === lang) o.selected = true; sel.appendChild(o); });
    const x = document.createElement('button');
    x.className = 'x'; x.textContent = '✕'; x.title = 'Đóng';
    x.onclick = closeWin;
    ctl.append(sel, x);
    bar.append(title, ctl);

    const src = document.createElement('div'); src.className = 'src';
    src.textContent = '"' + text.slice(0, 160) + (text.length > 160 ? '…' : '') + '"';
    const ipa = document.createElement('div'); ipa.className = 'ipa';
    const res = document.createElement('div'); res.className = 'res'; res.textContent = '⏳ Đang tra...';
    w.append(bar, src, ipa, res);
    root.appendChild(w);
    winEl = w;

    // vị trí: dưới vùng bôi đen, lật lên trên / dịch sang trái nếu tràn màn hình
    const bw = 380;
    let left = Math.min(Math.max(8, rect.left), window.innerWidth - bw - 12);
    w.style.left = left + 'px';
    w.style.top = (rect.bottom + 8) + 'px';
    requestAnimationFrame(() => {
      const r = w.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 8) w.style.top = Math.max(8, rect.top - r.height - 8) + 'px';
    });

    // kéo thả bằng thanh tiêu đề
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button,select')) return;
      const b = w.getBoundingClientRect(), dx = e.clientX - b.left, dy = e.clientY - b.top;
      bar.setPointerCapture(e.pointerId);
      const mv = ev => { w.style.left = (ev.clientX - dx) + 'px'; w.style.top = (ev.clientY - dy) + 'px'; };
      const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); };
      bar.addEventListener('pointermove', mv);
      bar.addEventListener('pointerup', up);
    });

    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const speak = speakText;
    const ipaRow = (flag, ipa, speakText, speakLang, inline) => {
      const row = el('div', 'ipa-row');
      row.append(el('span', 'ipa-flag', flag));
      row.append(el('span', ipa ? 'ipa-txt' : 'ipa-txt ipa-none', ipa ? '/' + ipa.replace(/^\/+|\/+$/g, '') + '/' : '—'));
      if (speakText) {
        const b = el('button', 'spk', '🔊');
        b.title = 'Đọc ' + (speakLang === 'en-GB' ? 'giọng Anh (UK)' : 'giọng Mỹ (US)');
        b.onclick = () => speak(speakText, speakLang);
        row.append(b);
      }
      return row;
    };
    const place = () => {
      const r2 = w.getBoundingClientRect();
      if (r2.bottom > window.innerHeight - 8) w.style.top = Math.max(8, rect.top - r2.height - 8) + 'px';
      if (r2.bottom > window.innerHeight - 8 && rect.top - r2.height - 8 < 8) w.style.top = '8px';
    };

    const noticeEl = t => {
        const n = el('div', null, t);
        n.style.cssText = 'margin:0 10px 8px;padding:4px 8px;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;color:#7F1D1D;line-height:1.5;';
        return n;
      };
    const render = r => {
      ipa.textContent = ''; res.textContent = '';
      if (!r) { res.textContent = '⚠️ Không kết nối được với extension. Thử tắt/bật lại ShadowTube ở chrome://extensions, rồi tải lại trang.'; return; }
      if (r.notice) res.appendChild(noticeEl(r.notice));
      const flag = { en: 'EN', vi: 'VI' };
      if (r.mode === 'text') {
        if (r.ipaUs || r.ipaUk) {
          ipa.append(ipaRow('🇺🇸 US', r.ipaUs, r.ipaUs ? text : '', 'en-US'), ipaRow('🇬🇧 UK', r.ipaUk, r.ipaUk ? text : '', 'en-GB'));
        }
        if (r.translation) res.appendChild(el('div', null, r.translation));
        return;
      }
      // chế độ từ điển
      if (r.head) {
        ipa.append(ipaRow('🇺🇸 US', r.head.us, r.head.word, 'en-US'), ipaRow('🇬🇧 UK', r.head.uk, r.head.word, 'en-GB'));
      }
      const dir = (flag[r.src] || '…') + ' → ' + (r.src === 'vi' ? 'EN' : (r.tl || '').toUpperCase());
      title.textContent = '🔎 Tra nhanh · ' + dir;
      const trLine = el('div', 'tr-line');
      trLine.append(el('div', 'tr-main', r.translation || ''));
      const tlc = LANG_CODE[r.src === 'vi' ? 'en' : r.tl];
      if (r.translation && tlc) {
        const sb = el('button', 'spk', '🔊');
        sb.title = 'Đọc bản dịch';
        sb.onclick = () => speak(r.translation, tlc);
        trLine.append(sb);
      }
      res.append(trLine);
      (r.groups || []).forEach(g => {
        const box = el('div', 'grp');
        const line = el('div');
        if (g.pos) line.append(el('span', 'pos', g.pos + (g.posVi ? ' · ' + g.posVi : '')));
        if (g.words && g.words.length) line.append(el('span', 'words', g.words.join(', ')));
        if (line.childNodes.length) box.append(line);
        if (g.head) {
          const h = el('div', 'head');
          h.append(el('span', 'head-w', g.head.word));
          const us = ipaRow('🇺🇸', g.head.us, g.head.word, 'en-US'), uk = ipaRow('🇬🇧', g.head.uk, g.head.word, 'en-GB');
          h.append(us, uk);
          box.append(h);
        }
        (g.defs || []).forEach(d => {
          const df = el('div', 'def');
          df.append(el('div', 'def-en', d.en));
          if (d.tr) df.append(el('div', 'def-tr', d.tr));
          if (d.ex) df.append(el('div', 'def-ex', '“' + d.ex + '”'));
          box.append(df);
        });
        const relLine = (label, arr, cls) => {
          if (!arr || !arr.length) return;
          const rel = el('div', 'rel');
          rel.append(el('span', 'rel-l', label));
          arr.forEach(w => {
            const c = el('button', 'chip' + (cls ? ' ' + cls : ''), w);
            c.title = 'Tra từ này';
            c.onclick = () => showBox(w, rect);
            rel.append(c);
          });
          box.append(rel);
        };
        relLine('≈ Đồng nghĩa', g.syn);
        relLine('≠ Trái nghĩa', g.ant, 'ant');
        res.append(box);
      });
    };

    const run = async () => {
      const my = ++reqId;
      res.textContent = '⏳ Đang tra...';
      ipa.textContent = '';
      let r;
      try { r = await chrome.runtime.sendMessage({ type: 'LOOKUP', text, lang }); } catch { r = null; }
      if (my !== reqId || !winEl) return;
      render(r);
      requestAnimationFrame(place);
    };
    sel.onchange = () => { lang = sel.value; try { chrome.storage.local.set({ st_lang: lang }); } catch {} run(); };
    run();
    void id;
  }

  function onMouseUp(e) {
    if (!on) return;
    if (e.composedPath && e.composedPath().includes(host)) return;
    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
      if (!text || text.length < 1 || text.length > 500) return;
      if (!sel.rangeCount) return;
      let rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) rect = { left: e.clientX, top: e.clientY, bottom: e.clientY + 4 };
      showBox(text, rect);
    }, 10);
  }
  function onMouseDown(e) {
    if (!on || !winEl) return;
    if (e.composedPath && e.composedPath().includes(host)) return;
    closeWin();
  }
  function onKey(e) { if (e.key === 'Escape') closeWin(); }

  const api = { on: false, listeners: [] };
  window.__shadowTubeLookup = {
    toggle: () => setOn(!on), setOn: v => setOn(!!v), isOn: () => on,
    onChange: fn => api.listeners.push(fn),
  };

  function setOn(v) {
    on = v;
    if (on) {
      document.addEventListener('mouseup', onMouseUp, true);
      document.addEventListener('mousedown', onMouseDown, true);
      document.addEventListener('keydown', onKey, true);
      toast('🔎 Tra nhanh: BẬT — bôi đen chữ để tra');
    } else {
      document.removeEventListener('mouseup', onMouseUp, true);
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('keydown', onKey, true);
      closeWin();
      toast('🔎 Tra nhanh: TẮT');
    }
    try { chrome.runtime.sendMessage({ type: 'LOOKUP_STATE', on }); } catch {}
    api.listeners.forEach(fn => { try { fn(on); } catch {} });
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'TOGGLE_LOOKUP') setOn(!on);
  });

  // Trang của chính extension (vd. reader.html "Script từ báo"): không chèn script từ ngoài được,
  // nên lookup.js được nạp thẳng vào trang và tự BẬT sẵn.
  if (location.protocol === 'chrome-extension:') setOn(true);
})();