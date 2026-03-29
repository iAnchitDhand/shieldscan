// ShieldScan v2 — Background Service Worker

const pageStats = {};

// ── Receive scan results from content script ──────────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'scanComplete' && sender.tab) {
    pageStats[sender.tab.id] = { ...msg.stats, tabId: sender.tab.id };
    const total = (msg.stats.flaggedImages || 0) + (msg.stats.flaggedTexts || 0) + (msg.stats.flaggedLinks || 0);
    if (total > 0) {
      chrome.action.setBadgeText({ text: String(total), tabId: sender.tab.id });
      const color = (msg.stats.flaggedLinks || 0) > 0 ? '#dc2626' : '#d97706';
      chrome.action.setBadgeBackgroundColor({ color, tabId: sender.tab.id });
      // Notify if phishing detected
      if ((msg.stats.flaggedLinks || 0) > 0) {
        chrome.notifications?.create({
          type: 'basic', iconUrl: 'icons/icon48.png',
          title: 'ShieldScan: Phishing Detected',
          message: `${msg.stats.flaggedLinks} suspicious link(s) found on ${new URL(msg.stats.url || '').hostname || 'this page'}`
        });
      }
    } else {
      chrome.action.setBadgeText({ text: '', tabId: sender.tab.id });
    }
    // Save to scan history
    addToHistory(msg.stats);
  }

  if (msg.action === 'getPageStats') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      sendResponse(tabs[0] ? (pageStats[tabs[0].id] || null) : null);
    });
    return true;
  }

  if (msg.action === 'getHistory') {
    chrome.storage.local.get(['scanHistory'], data => {
      sendResponse(data.scanHistory || []);
    });
    return true;
  }

  if (msg.action === 'clearHistory') {
    chrome.storage.local.set({ scanHistory: [] }, () => sendResponse(true));
    return true;
  }

  if (msg.action === 'exportReport') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      if (tabs[0]) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: openReportPage,
          args: [pageStats[tabs[0].id] || null]
        });
      }
    });
  }
});

// ── Scan history ──────────────────────────────────────────────
function addToHistory(stats) {
  chrome.storage.local.get(['scanHistory'], data => {
    const history = data.scanHistory || [];
    history.unshift({
      url: stats.url, title: stats.title, timestamp: stats.timestamp || Date.now(),
      flaggedImages: stats.flaggedImages || 0, flaggedTexts: stats.flaggedTexts || 0,
      flaggedLinks: stats.flaggedLinks || 0,
      imagesScanned: stats.imagesScanned || 0, textsScanned: stats.textsScanned || 0,
      linksScanned: stats.linksScanned || 0,
    });
    // Keep last 100 entries
    chrome.storage.local.set({ scanHistory: history.slice(0, 100) });
  });
}

// ── Clear badge when tab navigates ───────────────────────────
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    chrome.action.setBadgeText({ text: '', tabId }).catch(() => { });
    delete pageStats[tabId];
  }
});

// ── Context menu ──────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'ss-scan-image', title: 'ShieldScan: Analyse this image', contexts: ['image']
  });
  chrome.contextMenus.create({
    id: 'ss-scan-link', title: 'ShieldScan: Check this link', contexts: ['link']
  });
  chrome.contextMenus.create({
    id: 'ss-rescan', title: 'ShieldScan: Re-scan this page', contexts: ['page']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'ss-rescan') {
    chrome.tabs.sendMessage(tab.id, { action: 'rescan' });
  }
  if (info.menuItemId === 'ss-scan-link' && info.linkUrl) {
    chrome.tabs.sendMessage(tab.id, { action: 'scanUrl', url: info.linkUrl });
  }
});

// ── Report opener (injected into page) ────────────────────────
function openReportPage(stats) {
  if (!stats) { alert('ShieldScan: No scan data for this page yet. Please run a scan first.'); return; }
  // Build minimal HTML report inline
  const d = new Date(stats.timestamp || Date.now()).toLocaleString();
  const total = (stats.flaggedImages || 0) + (stats.flaggedTexts || 0) + (stats.flaggedLinks || 0);
  const riskColor = total === 0 ? '#16a34a' : total <= 3 ? '#d97706' : '#dc2626';
  const riskLabel = total === 0 ? 'Low' : total <= 3 ? 'Medium' : 'High';

  const signalMap = {
    uniform_noise: 'Uniform noise', compact_palette: 'Compact palette', smooth_edges: 'Smooth edges',
    edge_anomalies: 'Edge anomalies', frequency_artifacts: 'Freq. artifacts', high_symmetry: 'High symmetry',
    regular_texture: 'Regular texture', standard_ai_size: 'Standard AI size',
    uniform_sentences: 'Uniform sentences', ai_phrases: 'AI phrases',
    low_lexical_diversity: 'Low lexical diversity', passive_overuse: 'Passive overuse',
    low_burstiness: 'Low burstiness', high_bigram_diversity: 'High bigram diversity',
    ip_hostname: 'IP hostname', deep_subdomain: 'Deep subdomain', homoglyph_domain: 'Homoglyph domain',
    brand_in_subdomain: 'Brand in subdomain', long_url: 'Long URL', suspicious_path: 'Suspicious path',
    heavy_encoding: 'Heavy encoding', no_https: 'No HTTPS', suspicious_tld: 'Suspicious TLD',
    trusted_tld: 'Trusted TLD', many_dashes: 'Many dashes', at_symbol: '@ in URL',
    safe_browsing_hit: 'Safe Browsing flag', cross_origin: 'Cross-origin'
  };
  const sn = (k) => signalMap[k] || k;

  const sev = (score) => score >= 70 ? `<span style="background:#fee2e2;color:#dc2626;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">HIGH·${score}%</span>` :
    score >= 40 ? `<span style="background:#fef3c7;color:#d97706;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">MED·${score}%</span>` :
      `<span style="background:#dbeafe;color:#2563eb;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">LOW·${score}%</span>`;

  const tRow = (cols) => `<tr style="border-bottom:1px solid #f1f5f9;">${cols.map(c => `<td style="padding:8px 12px;font-size:12px;">${c}</td>`).join('')}</tr>`;
  const thead = (cols) => `<thead><tr style="background:#f8fafc;">${cols.map(c => `<th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;">${c}</th>`).join('')}</tr></thead>`;

  const imgTable = (stats.imageResults || []).length > 0 ? `
    <h2 style="font-size:15px;font-weight:700;margin:24px 0 12px;color:#1e293b;">🖼 Flagged Images (${stats.imageResults.length})</h2>
    <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;">
      ${thead(['#', 'Source', 'Score', 'Signals'])}
      <tbody>${(stats.imageResults || []).map((r, i) => tRow([i + 1, `<span style="font-family:monospace;font-size:10px;color:#475569;">${(r.src || '').slice(0, 50)}…</span>`, sev(r.score), (r.signals || []).map(sn).join(', ')])).join('')}</tbody>
    </table>` : '';

  const txtTable = (stats.textResults || []).length > 0 ? `
    <h2 style="font-size:15px;font-weight:700;margin:24px 0 12px;color:#1e293b;">📝 Flagged Text Blocks (${stats.textResults.length})</h2>
    <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;">
      ${thead(['#', 'Excerpt', 'Score', 'Signals'])}
      <tbody>${(stats.textResults || []).map((r, i) => tRow([i + 1, `<span style="color:#475569;">${(r.excerpt || '').slice(0, 80).replace(/</g, '&lt;')}</span>`, sev(r.score), (r.signals || []).map(sn).join(', ')])).join('')}</tbody>
    </table>` : '';

  const lnkTable = (stats.linkResults || []).length > 0 ? `
    <h2 style="font-size:15px;font-weight:700;margin:24px 0 12px;color:#1e293b;">🔒 Suspicious Links (${stats.linkResults.length})</h2>
    <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;">
      ${thead(['#', 'URL', 'Score', 'Signals'])}
      <tbody>${(stats.linkResults || []).map((r, i) => tRow([i + 1, `<span style="font-family:monospace;font-size:10px;color:#475569;">${(r.url || '').slice(0, 70)}</span>`, sev(r.score), (r.signals || []).map(sn).join(', ')])).join('')}</tbody>
    </table>` : '';

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ShieldScan Report</title>
    <style>*{box-sizing:border-box;margin:0;padding:0;}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1e293b;padding:0;}
    @media print{.no-print{display:none!important;}body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
    </style></head><body>
    <div class="no-print" style="background:#f8fafc;border-bottom:1px solid #e2e8f0;padding:12px 24px;display:flex;gap:12px;align-items:center;">
      <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:10px 20px;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer;">Print / Save as PDF</button>
      <span style="font-size:12px;color:#64748b;">File → Print → Save as PDF</span>
    </div>
    <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:32px 40px;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
        <div style="font-size:26px;">🛡</div>
        <div><div style="font-size:22px;font-weight:800;">ShieldScan</div><div style="font-size:11px;opacity:.7;text-transform:uppercase;letter-spacing:.05em;">AI Content Detection Report v2.0</div></div>
        <div style="margin-left:auto;text-align:right;font-size:12px;opacity:.8;">${d}</div>
      </div>
      <div style="background:rgba(255,255,255,.12);border-radius:10px;padding:14px 18px;">
        <div style="font-size:13px;font-weight:600;">${(stats.title || '').replace(/</g, '&lt;')}</div>
        <div style="font-size:10px;opacity:.6;font-family:monospace;margin-top:4px;">${(stats.url || '').replace(/</g, '&lt;')}</div>
      </div>
    </div>
    <div style="padding:24px 40px;display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:14px;border-bottom:1px solid #f1f5f9;">
      <div style="background:#fef2f2;border:1px solid #fee2e2;border-radius:10px;padding:14px 16px;"><div style="font-size:10px;color:#ef4444;font-weight:600;text-transform:uppercase;margin-bottom:4px;">AI Images</div><div style="font-size:28px;font-weight:800;color:#dc2626;">${stats.flaggedImages || 0}</div><div style="font-size:10px;color:#ef4444;">of ${stats.imagesScanned || 0}</div></div>
      <div style="background:#fffbeb;border:1px solid #fef3c7;border-radius:10px;padding:14px 16px;"><div style="font-size:10px;color:#f59e0b;font-weight:600;text-transform:uppercase;margin-bottom:4px;">AI Text</div><div style="font-size:28px;font-weight:800;color:#d97706;">${stats.flaggedTexts || 0}</div><div style="font-size:10px;color:#f59e0b;">of ${stats.textsScanned || 0}</div></div>
      <div style="background:#fef2f2;border:1px solid #fee2e2;border-radius:10px;padding:14px 16px;"><div style="font-size:10px;color:#ef4444;font-weight:600;text-transform:uppercase;margin-bottom:4px;">Phishing Links</div><div style="font-size:28px;font-weight:800;color:#dc2626;">${stats.flaggedLinks || 0}</div><div style="font-size:10px;color:#ef4444;">of ${stats.linksScanned || 0}</div></div>
      <div style="background:#f0fdf4;border:1px solid #dcfce7;border-radius:10px;padding:14px 16px;"><div style="font-size:10px;color:#16a34a;font-weight:600;text-transform:uppercase;margin-bottom:4px;">Risk Level</div><div style="font-size:24px;font-weight:800;color:${riskColor};">${riskLabel}</div><div style="font-size:10px;color:#16a34a;">${total} threat${total !== 1 ? 's' : ''}</div></div>
    </div>
    <div style="padding:24px 40px;">${imgTable}${txtTable}${lnkTable}
      ${total === 0 ? '<div style="text-align:center;padding:40px;color:#94a3b8;font-size:14px;">✓ No AI-generated content or phishing links detected on this page.</div>' : ''}
    </div>
    <div style="padding:16px 40px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;display:flex;justify-content:space-between;">
      <span>ShieldScan v2.0 · Heuristic analysis · Probabilistic, not definitive</span>
      <span>Mind Installers Hackathon 4.0 · IIMT College of Engineering</span>
    </div>
    </body></html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
} 