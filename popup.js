// ShieldScan v2 — Popup Script
document.addEventListener('DOMContentLoaded', () => {

  // ── Tab switching ─────────────────────────────────────────
  document.querySelectorAll('.tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('.tab,.panel').forEach(el => el.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab)?.classList.add('active');
      if (tab.dataset.tab === 'history') loadHistory();
    };
  });

  // ── Load prefs ────────────────────────────────────────────
  chrome.storage.local.get(['enabled', 'lang', 'minScore', 'safeBrowsingKey', 'optImages', 'optTexts', 'optLinks', 'optBar'], prefs => {
    const enabled = prefs.enabled !== false;
    document.getElementById('main-tgl').checked = enabled;
    document.getElementById('tgl-lbl').textContent = enabled ? 'On' : 'Off';

    const lang = prefs.lang || 'en';
    document.getElementById('lang-en').classList.toggle('active', lang === 'en');
    document.getElementById('lang-hi').classList.toggle('active', lang === 'hi');

    const score = prefs.minScore || 30;
    document.getElementById('sensitivity').value = score;
    document.getElementById('sens-val').textContent = score + '%';

    document.getElementById('sb-key').value = prefs.safeBrowsingKey || '';
    document.getElementById('opt-images').checked = prefs.optImages !== false;
    document.getElementById('opt-texts').checked = prefs.optTexts !== false;
    document.getElementById('opt-links').checked = prefs.optLinks !== false;
    document.getElementById('opt-bar').checked = prefs.optBar !== false;

    loadStats();
  });

  // ── Main toggle ───────────────────────────────────────────
  document.getElementById('main-tgl').onchange = function () {
    const en = this.checked;
    document.getElementById('tgl-lbl').textContent = en ? 'On' : 'Off';
    chrome.storage.local.set({ enabled: en });
    sendTab({ action: 'toggle', enabled: en });
    if (!en) setStatus('idle', 'Extension paused');
  };

  // ── Language ──────────────────────────────────────────────
  document.getElementById('lang-en').onclick = () => setLang('en');
  document.getElementById('lang-hi').onclick = () => setLang('hi');
  function setLang(lang) {
    chrome.storage.local.set({ lang });
    sendTab({ action: 'setLang', lang });
    document.getElementById('lang-en').classList.toggle('active', lang === 'en');
    document.getElementById('lang-hi').classList.toggle('active', lang === 'hi');
  }

  // ── Sensitivity ───────────────────────────────────────────
  document.getElementById('sensitivity').oninput = function () {
    const val = parseInt(this.value);
    document.getElementById('sens-val').textContent = val + '%';
    chrome.storage.local.set({ minScore: val });
  };

  // ── Safe Browsing key ─────────────────────────────────────
  document.getElementById('sb-key').onchange = function () {
    chrome.storage.local.set({ safeBrowsingKey: this.value.trim() });
  };

  // ── Scan options ──────────────────────────────────────────
  ['opt-images', 'opt-texts', 'opt-links', 'opt-bar'].forEach(id => {
    document.getElementById(id).onchange = function () {
      const key = { 'opt-images': 'optImages', 'opt-texts': 'optTexts', 'opt-links': 'optLinks', 'opt-bar': 'optBar' }[id];
      chrome.storage.local.set({ [key]: this.checked });
    };
  });

  // ── Buttons ───────────────────────────────────────────────
  document.getElementById('btn-rescan').onclick = () => {
    setStatus('scanning', 'Rescanning...');
    clearStats();
    sendTab({ action: 'rescan' });
    setTimeout(loadStats, 3500);
  };

  document.getElementById('btn-scan').onclick = () => {
    setStatus('scanning', 'Injecting scanner...');
    chrome.scripting.executeScript({
      target: { allFrames: false },
      func: () => {
        window.__shieldscanV2Loaded = false;
        document.querySelectorAll('[data-ss-v2]').forEach(el => delete el.dataset.ssV2);
        document.querySelectorAll('.ss-badge,.ss-text-badge').forEach(b => b.remove());
        document.getElementById('ss-summary-bar')?.remove();
      }
    }, () => {
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (!tabs[0]) return;
        chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ['content.js'] });
        setTimeout(loadStats, 3800);
      });
    });
  };

  document.getElementById('btn-export').onclick = () => {
    chrome.runtime.sendMessage({ action: 'exportReport' });
    setTimeout(window.close, 200);
  };

  document.getElementById('btn-clear-hist').onclick = () => {
    chrome.runtime.sendMessage({ action: 'clearHistory' }, () => loadHistory());
  };

  // ── Load stats ────────────────────────────────────────────
  function loadStats() {
    chrome.runtime.sendMessage({ action: 'getPageStats' }, stats => {
      if (chrome.runtime.lastError || !stats) {
        setStatus('idle', 'No data — click "Scan now"');
        return;
      }
      renderStats(stats);
    });
  }

  function renderStats(stats) {
    const total = (stats.flaggedImages || 0) + (stats.flaggedTexts || 0) + (stats.flaggedLinks || 0);
    setStatus('done', total > 0 ? `${total} threat${total !== 1 ? 's' : ''} detected` : 'Scan complete — nothing flagged');

    document.getElementById('s-ai-img').textContent = stats.flaggedImages ?? 0;
    document.getElementById('s-ai-txt').textContent = stats.flaggedTexts ?? 0;
    document.getElementById('s-ai-lnk').textContent = stats.flaggedLinks ?? 0;
    document.getElementById('s-scanned').textContent = (stats.imagesScanned || 0) + (stats.textsScanned || 0) + (stats.linksScanned || 0);
    document.getElementById('d-img').textContent = stats.flaggedImages ?? 0;
    document.getElementById('d-txt').textContent = stats.flaggedTexts ?? 0;
    document.getElementById('d-lnk').textContent = stats.flaggedLinks ?? 0;

    if (stats.url) {
      try {
        const h = new URL(stats.url).hostname;
        const el = document.getElementById('d-url');
        el.textContent = h; el.title = stats.url;
      } catch { document.getElementById('d-url').textContent = stats.url; }
    }

    if (stats.timestamp) {
      const sec = Math.round((Date.now() - stats.timestamp) / 1000);
      document.getElementById('scan-time').textContent = sec < 60 ? `${sec}s ago` : `${Math.round(sec / 60)}m ago`;
    }

    document.getElementById('s-ai-img').className = 'stat-val ' + (stats.flaggedImages > 0 ? 'danger' : 'safe');
    document.getElementById('s-ai-lnk').className = 'stat-val ' + (stats.flaggedLinks > 0 ? 'danger' : 'safe');
    document.getElementById('s-ai-txt').className = 'stat-val ' + (stats.flaggedTexts > 0 ? 'warning' : 'safe');
  }

  // ── History tab ───────────────────────────────────────────
  function loadHistory() {
    chrome.runtime.sendMessage({ action: 'getHistory' }, items => {
      if (chrome.runtime.lastError) return;
      const el = document.getElementById('hist-list');
      if (!items || items.length === 0) {
        el.innerHTML = '<div class="hist-empty">No scan history yet</div>';
        return;
      }
      el.innerHTML = items.slice(0, 30).map(item => {
        const total = (item.flaggedImages || 0) + (item.flaggedTexts || 0) + (item.flaggedLinks || 0);
        const d = new Date(item.timestamp).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
        const riskColor = total === 0 ? '#4ade80' : total <= 2 ? '#fbbf24' : '#f87171';
        let hostname = item.url;
        try { hostname = new URL(item.url).hostname; } catch { }
        return `<div class="hist-item" title="${item.url || ''}">
          <div class="hist-url">${hostname}</div>
          <div class="hist-meta">
            <span style="color:${riskColor}">● ${total} threat${total !== 1 ? 's' : ''}</span>
            <span>${item.flaggedImages || 0} img</span>
            <span>${item.flaggedTexts || 0} txt</span>
            <span>${item.flaggedLinks || 0} links</span>
            <span style="margin-left:auto;">${d}</span>
          </div>
        </div>`;
      }).join('');
    });
  }

  // ── Helpers ───────────────────────────────────────────────
  function clearStats() {
    ['s-ai-img', 's-ai-txt', 's-ai-lnk', 's-scanned', 'd-img', 'd-txt', 'd-lnk'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = '—'; });
  }
  function setStatus(type, text) {
    document.getElementById('sdot').className = 'sdot ' + type;
    document.getElementById('stxt').textContent = text;
  }
  function sendTab(msg) {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => { if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, msg).catch(() => { }); });
  }

  loadStats();
  setTimeout(loadStats, 1500);
});