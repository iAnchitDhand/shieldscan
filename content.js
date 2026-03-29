// ============================================================
// ShieldScan v2 — Content Script
// AI image detection · AI text detection · Phishing URL scan
// Hindi/English · Summary bar · Mutation observer · PDF export
// ============================================================
(function () {
  'use strict';
  if (window.__shieldscanV2Loaded) return;
  window.__shieldscanV2Loaded = true;

  // ── Config ──────────────────────────────────────────────────
  const CFG = {
    imageMinSize: 80,
    textMinLength: 80,
    textMinWords: 15,
    textTags: ['p', 'article', 'section', 'blockquote', 'div', 'li', 'h1', 'h2', 'h3'],
    linkScanEnabled: true,
    scanDelay: 900,
    batchSize: 4,
  };

  // ── State ───────────────────────────────────────────────────
  const S = {
    enabled: true, lang: 'en', minScore: 30, safeBrowsingKey: '',
    imagesScanned: 0, textsScanned: 0, linksScanned: 0,
    flaggedImages: 0, flaggedTexts: 0, flaggedLinks: 0,
    imageResults: [], textResults: [], linkResults: [],
    activeTooltip: null, observer: null,
  };

  // ── Boot ────────────────────────────────────────────────────
  chrome.storage.local.get(['enabled', 'lang', 'minScore', 'safeBrowsingKey'], prefs => {
    S.enabled = prefs.enabled !== false;
    S.lang = prefs.lang || 'en';
    S.minScore = prefs.minScore || 30;
    S.safeBrowsingKey = prefs.safeBrowsingKey || '';
    if (S.enabled) setTimeout(startScan, CFG.scanDelay);
  });

  chrome.runtime.onMessage.addListener(msg => {
    if (msg.action === 'toggle') { S.enabled = msg.enabled; S.enabled ? startScan() : removeAll(); }
    if (msg.action === 'rescan') { removeAll(); setTimeout(startScan, 300); }
    if (msg.action === 'setLang') { S.lang = msg.lang; }
  });

  // ── Translations ────────────────────────────────────────────
  const STR = {
    en: {
      likely_ai: 'Likely AI', possibly_ai: 'Possibly AI', uncertain: 'Uncertain',
      phishing: 'Phishing', suspicious: 'Suspicious URL',
      label_likely_ai: 'Likely AI-generated', label_possibly_ai: 'Possibly AI-generated',
      label_uncertain: 'Uncertain', label_likely_human: 'Likely human',
      label_phishing: 'Phishing site', label_suspicious: 'Suspicious URL', label_safe: 'Safe',
      ai_prob: 'AI probability', signals: 'Detection signals',
      footer: 'ShieldScan · Heuristic analysis · Not 100% accurate',
      img_analysis: 'Image Analysis', txt_analysis: 'Text Analysis', url_analysis: 'URL Analysis',
      phish_title: 'Phishing site detected',
      phish_body: 'This URL matches known phishing patterns. Do not enter passwords or bank details.',
      phish_proceed: 'I understand the risk', phish_back: 'Go back (recommended)',
      sum_images: 'AI images flagged', sum_texts: 'AI text blocks flagged',
      sum_phishing: 'phishing links', sum_scanned: 'scanned',
    },
    hi: {
      likely_ai: 'AI निर्मित', possibly_ai: 'शायद AI', uncertain: 'अनिश्चित',
      phishing: 'फ़िशिंग', suspicious: 'संदिग्ध लिंक',
      label_likely_ai: 'AI निर्मित (संभावित)', label_possibly_ai: 'AI निर्मित (संभव)',
      label_uncertain: 'अनिश्चित', label_likely_human: 'मानव निर्मित',
      label_phishing: 'फ़िशिंग साइट', label_suspicious: 'संदिग्ध URL', label_safe: 'सुरक्षित',
      ai_prob: 'AI संभावना', signals: 'पहचान संकेत',
      footer: 'ShieldScan · अनुमानित विश्लेषण · 100% सटीक नहीं',
      img_analysis: 'छवि विश्लेषण', txt_analysis: 'पाठ विश्लेषण', url_analysis: 'URL विश्लेषण',
      phish_title: 'फ़िशिंग साइट का पता चला',
      phish_body: 'यह URL ज्ञात फ़िशिंग पैटर्न से मेल खाता है। पासवर्ड या बैंक विवरण न दें।',
      phish_proceed: 'मैं जोखिम समझता हूं', phish_back: 'वापस जाएं (अनुशंसित)',
      sum_images: 'AI छवियां चिह्नित', sum_texts: 'AI टेक्स्ट ब्लॉक चिह्नित',
      sum_phishing: 'फ़िशिंग लिंक', sum_scanned: 'स्कैन किए गए',
    }
  };
  const T = (k) => (STR[S.lang] || STR.en)[k] || (STR.en)[k] || k;

  const SIGNAL_NAMES = {
    en: {
      uniform_noise: 'Uniform noise', compact_palette: 'Compact palette', smooth_edges: 'Smooth edges',
      edge_anomalies: 'Edge anomalies', frequency_artifacts: 'Freq. artifacts', high_symmetry: 'High symmetry',
      regular_texture: 'Regular texture', uniform_sentences: 'Uniform sentences', ai_phrases: 'AI phrases',
      low_lexical_diversity: 'Low lexical diversity', passive_overuse: 'Passive overuse',
      low_burstiness: 'Low burstiness', ip_hostname: 'IP hostname', deep_subdomain: 'Deep subdomain',
      homoglyph_domain: 'Homoglyph domain', brand_in_subdomain: 'Brand in subdomain',
      long_url: 'Long URL', suspicious_path: 'Suspicious path', heavy_encoding: 'Heavy encoding',
      no_https: 'No HTTPS', suspicious_tld: 'Suspicious TLD', trusted_tld: 'Trusted TLD',
      many_dashes: 'Many dashes', at_symbol: '@ in URL', double_slash: 'Double slash',
      cross_origin: 'Cross-origin', safe_browsing_hit: 'Safe Browsing flag'
    },
    hi: {
      uniform_noise: 'एकसमान शोर', compact_palette: 'सीमित रंग', smooth_edges: 'चिकनी किनारियां',
      edge_anomalies: 'किनारे विसंगति', frequency_artifacts: 'आवृत्ति कलाकृति', high_symmetry: 'उच्च समरूपता',
      regular_texture: 'नियमित बनावट', uniform_sentences: 'एकसमान वाक्य', ai_phrases: 'AI वाक्यांश',
      low_lexical_diversity: 'कम शाब्दिक विविधता', passive_overuse: 'अत्यधिक कर्मवाच्य',
      low_burstiness: 'कम विस्फोटकता', ip_hostname: 'IP होस्टनेम', deep_subdomain: 'गहरा उप-डोमेन',
      homoglyph_domain: 'मिलता-जुलता डोमेन', brand_in_subdomain: 'उप-डोमेन में ब्रांड',
      long_url: 'लंबा URL', suspicious_path: 'संदिग्ध पथ', heavy_encoding: 'भारी एन्कोडिंग',
      no_https: 'HTTPS नहीं', suspicious_tld: 'संदिग्ध TLD', trusted_tld: 'विश्वसनीय TLD',
      many_dashes: 'कई डैश', at_symbol: 'URL में @', double_slash: 'डबल स्लैश',
      cross_origin: 'क्रॉस-ओरिजिन', safe_browsing_hit: 'Safe Browsing चेतावनी'
    }
  };
  const SN = (k) => ((SIGNAL_NAMES[S.lang] || SIGNAL_NAMES.en)[k]) || k;

  // ══════════════════════════════════════════════════════════════
  // IMAGE ENGINE
  // ══════════════════════════════════════════════════════════════
  async function analyzeImage(img) {
    return new Promise(resolve => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const MAX = 256;
        const w = Math.min(img.naturalWidth || img.width || 100, MAX);
        const h = Math.min(img.naturalHeight || img.height || 100, MAX);
        if (w < 20 || h < 20) { resolve({ score: 0, signals: [], label: 'skip', confidence: 0 }); return; }
        canvas.width = w; canvas.height = h;
        try { ctx.drawImage(img, 0, 0, w, h); }
        catch { resolve({ score: 0, signals: ['cross_origin'], label: 'skip', confidence: 0 }); return; }
        const { data: px } = ctx.getImageData(0, 0, w, h);
        let score = 0; const sig = [];

        // 1. Noise uniformity
        const cs = 16, vars = [];
        for (let cy = 0; cy < h - cs; cy += cs) for (let cx2 = 0; cx2 < w - cs; cx2 += cs) {
          const v = []; for (let dy = 0; dy < cs; dy++) for (let dx = 0; dx < cs; dx++) { const i = ((cy + dy) * w + (cx2 + dx)) * 4; v.push(.299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2]); }
          const m = v.reduce((a, b) => a + b, 0) / v.length; vars.push(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
        }
        if (vars.length) { const av = vars.reduce((a, b) => a + b, 0) / vars.length; if (vars.reduce((a, b) => a + (b - av) ** 2, 0) / vars.length / (av + 1) < 15) { score += 25; sig.push('uniform_noise'); } }

        // 2. Color palette compactness
        const bk = new Set(); for (let i = 0; i < px.length; i += 4) bk.add((px[i] >> 3) << 10 | (px[i + 1] >> 3) << 5 | (px[i + 2] >> 3));
        if (bk.size / (px.length / 4) < 0.08) { score += 20; sig.push('compact_palette'); }

        // 3. Edge analysis (Sobel)
        let es = 0, ec = 0; const edges = [];
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
          const g = (px, py) => { const i = (py * w + px) * 4; return .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2]; };
          const gx = -g(x - 1, y - 1) + g(x + 1, y - 1) - 2 * g(x - 1, y) + 2 * g(x + 1, y) - g(x - 1, y + 1) + g(x + 1, y + 1);
          const gy = -g(x - 1, y - 1) - 2 * g(x, y - 1) - g(x + 1, y - 1) + g(x - 1, y + 1) + 2 * g(x, y + 1) + g(x + 1, y + 1);
          const m = Math.sqrt(gx * gx + gy * gy); edges.push(m); es += m; ec++;
        }
        const ae = es / ec;
        if (ae < 8) { score += 20; sig.push('smooth_edges'); }
        const an = edges.filter(e => e > ae * 8).length / ec;
        if (an > 0.002 && an < 0.02) { score += 15; sig.push('edge_anomalies'); }

        // 4. Block artifact / frequency proxy
        let bd = 0, bc = 0, id = 0, ic = 0;
        for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
          const i = (y * w + x) * 4, ir = (y * w + (x + 1)) * 4, ib = ((y + 1) * w + x) * 4;
          const gc = .299 * px[i] + .587 * px[i + 1] + .114 * px[i + 2], gr = .299 * px[ir] + .587 * px[ir + 1] + .114 * px[ir + 2], gb = .299 * px[ib] + .587 * px[ib + 1] + .114 * px[ib + 2];
          if ((x % 8 === 7) || (y % 8 === 7)) { bd += Math.abs(gc - gr) + Math.abs(gc - gb); bc += 2; } else { id += Math.abs(gc - gr) + Math.abs(gc - gb); ic += 2; }
        }
        if (ic > 0 && bc > 0 && (bd / bc) / (id / ic) > 1.4) { score += 20; sig.push('frequency_artifacts'); }

        // 5. Symmetry
        let sd = 0, sc = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < Math.floor(w / 2); x++) { const l = (y * w + x) * 4, r = (y * w + (w - 1 - x)) * 4; sd += Math.abs(px[l] - px[r]) + Math.abs(px[l + 1] - px[r + 1]) + Math.abs(px[l + 2] - px[r + 2]); sc += 3; }
        if (sc && 1 - (sd / sc) / 255 > 0.88) { score += 15; sig.push('high_symmetry'); }

        // 6. Texture regularity
        const th = new Array(256).fill(0); let tp = 0;
        for (let y = 0; y < h - 4; y += 2) for (let x = 0; x < w - 4; x += 2) {
          const i1 = (y * w + x) * 4, i2 = ((y + 4) * w + (x + 4)) * 4;
          const g1 = Math.round(.299 * px[i1] + .587 * px[i1 + 1] + .114 * px[i1 + 2]), g2 = Math.round(.299 * px[i2] + .587 * px[i2 + 1] + .114 * px[i2 + 2]);
          th[Math.abs(g1 - g2)]++; tp++;
        }
        let ent = 0; for (let i = 0; i < 256; i++) { const p = th[i] / tp; if (p > 0) ent -= p * Math.log2(p); }
        if (ent < 3.5) { score += 10; sig.push('regular_texture'); }

        // 7. Aspect ratio anomaly (many AI images are very square / exact 512x512)
        const ar = (img.naturalWidth || w) / (img.naturalHeight || h);
        if (Math.abs(ar - 1) < 0.02 && (img.naturalWidth === 512 || img.naturalWidth === 1024)) { score += 10; sig.push('standard_ai_size'); }

        score = Math.min(score, 100);
        const label = score >= 70 ? 'likely_ai' : score >= 40 ? 'possibly_ai' : score >= 20 ? 'uncertain' : 'likely_human';
        resolve({ score, signals: sig, label, confidence: score });
      } catch { resolve({ score: 0, signals: ['error'], label: 'skip', confidence: 0 }); }
    });
  }

  // ══════════════════════════════════════════════════════════════
  // TEXT ENGINE
  // ══════════════════════════════════════════════════════════════
  function analyzeText(text) {
    if (!text || text.trim().length < CFG.textMinLength) return { score: 0, signals: [], label: 'skip', confidence: 0 };
    const tr = text.trim(); let score = 0; const sig = [];
    const sentences = tr.match(/[^.!?।]+[.!?।]+/g) || [];

    // 1. Sentence length uniformity
    if (sentences.length >= 3) {
      const lens = sentences.map(s => s.trim().length);
      const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
      const cv = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / lens.length) / mean;
      if (cv < 0.25) { score += 20; sig.push('uniform_sentences'); }
    }

    // 2. AI filler phrases — English + Hindi
    const aiPhr = ['it is worth noting', 'it is important to note', 'in conclusion', 'in summary',
      'to summarize', 'furthermore,', 'moreover,', 'additionally,', 'delve into', 'dive into',
      'comprehensive', 'multifaceted', 'nuanced', 'pivotal', 'at its core', 'in the realm of',
      'when it comes to', 'on the other hand', 'needless to say', 'it goes without saying',
      'as mentioned', 'as previously', 'as we can see', 'overall,', 'in addition,',
      // Hindi
      'यह ध्यान देने योग्य', 'यह महत्वपूर्ण है', 'इसके अलावा', 'निष्कर्ष में',
      'सारांश में', 'इसके साथ ही', 'समग्र रूप से', 'व्यापक दृष्टिकोण'];
    const lc = tr.toLowerCase();
    const hits = aiPhr.filter(p => lc.includes(p));
    if (hits.length >= 2) { score += Math.min(hits.length * 8, 30); sig.push('ai_phrases'); }

    // 3. Lexical diversity (TTR)
    const words = tr.toLowerCase().replace(/[^a-zа-яअ-ह\s]/g, '').split(/\s+/).filter(Boolean);
    if (words.length > 30) { const ttr = new Set(words).size / words.length; if (ttr < 0.45) { score += 15; sig.push('low_lexical_diversity'); } }

    // 4. Passive voice overuse
    const pv = (tr.match(/\b(is|are|was|were|be|been|being)\s+\w+ed\b/gi) || []).length;
    if (sentences.length > 0 && pv / sentences.length > 0.4) { score += 10; sig.push('passive_overuse'); }

    // 5. Burstiness
    const wf = {}; words.forEach(w => wf[w] = (wf[w] || 0) + 1);
    const freqs = Object.values(wf).filter(f => f > 1);
    if (freqs.length > 0 && words.length > 50) {
      const af = freqs.reduce((a, b) => a + b, 0) / freqs.length;
      const burst = Math.sqrt(freqs.reduce((a, b) => a + (b - af) ** 2, 0) / freqs.length) / (af + .001);
      if (burst < 0.6) { score += 15; sig.push('low_burstiness'); }
    }

    // 6. Perplexity proxy — count rare bigrams
    const bigrams = {};
    for (let i = 0; i < words.length - 1; i++) { const bg = words[i] + '_' + words[i + 1]; bigrams[bg] = (bigrams[bg] || 0) + 1; }
    const uniqueBg = Object.keys(bigrams).length;
    const bgDiversity = words.length > 10 ? uniqueBg / (words.length - 1) : 1;
    if (bgDiversity > 0.9 && words.length > 40) { score += 10; sig.push('high_bigram_diversity'); }

    score = Math.min(score, 100);
    const label = score >= 70 ? 'likely_ai' : score >= 40 ? 'possibly_ai' : score >= 20 ? 'uncertain' : 'likely_human';
    return { score, signals: sig, label, confidence: score, excerpt: tr.slice(0, 100) + '…' };
  }

  // ══════════════════════════════════════════════════════════════
  // PHISHING / URL ENGINE
  // ══════════════════════════════════════════════════════════════
  const BRANDS = ['paypal', 'paytm', 'phonepe', 'googl', 'google', 'microsoft', 'amazon', 'flipkart',
    'hdfc', 'sbi', 'icici', 'axis', 'kotak', 'icloud', 'apple', 'facebook', 'instagram', 'whatsapp',
    'telegram', 'twitter', 'linkedin', 'netflix', 'airtel', 'jio', 'bsnl', 'irctc', 'uidai',
    'aadhar', 'aadhaar', 'incometax', 'epfo', 'digilocker', 'cowin'];
  const SUSP_WORDS = ['login', 'signin', 'verify', 'verification', 'secure', 'account', 'update',
    'confirm', 'password', 'credential', 'banking', 'wallet', 'payment', 'transfer', 'reward',
    'prize', 'winner', 'lucky', 'free', 'offer', 'urgent', 'alert', 'suspended', 'kyc', 'otp', 'cvv'];
  const SUSP_TLDS = new Set(['xyz', 'tk', 'ml', 'ga', 'cf', 'gq', 'pw', 'top', 'click', 'download', 'zip', 'cc']);
  const SAFE_TLDS = new Set(['gov', 'edu', 'mil', 'gov.in', 'ac.in', 'nic.in', 'org']);

  function analyzeURL(urlStr) {
    const res = { score: 0, signals: [], label: 'safe', confidence: 0, url: urlStr };
    let url;
    try { url = new URL(urlStr); } catch { return res; }
    const host = url.hostname.toLowerCase(), path = url.pathname.toLowerCase(), full = urlStr.toLowerCase();
    const parts = host.split('.');

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) { res.score += 35; res.signals.push('ip_hostname'); }

    const depth = parts.length - 2;
    if (depth >= 3) { res.score += Math.min(depth * 8, 25); res.signals.push('deep_subdomain'); }

    // Homoglyph
    const hmap = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '@': 'a', 'vv': 'w', 'rn': 'm', 'cl': 'd' };
    let norm = host; for (const [f, r] of Object.entries(hmap)) norm = norm.replaceAll(f, r);
    if (norm !== host && BRANDS.some(b => norm.includes(b))) { res.score += 40; res.signals.push('homoglyph_domain'); }

    // Brand in subdomain (not registered domain)
    const regDom = parts.slice(-2).join('.');
    const bSub = BRANDS.find(b => host.includes(b) && !regDom.includes(b));
    if (bSub && !res.signals.includes('homoglyph_domain')) { res.score += 30; res.signals.push('brand_in_subdomain'); }

    if (urlStr.length > 100) { res.score += Math.min(Math.floor((urlStr.length - 100) / 20) * 5, 20); res.signals.push('long_url'); }

    const pHits = SUSP_WORDS.filter(w => path.includes(w));
    if (pHits.length >= 2) { res.score += Math.min(pHits.length * 6, 25); res.signals.push('suspicious_path'); }

    const enc = (urlStr.match(/%[0-9a-f]{2}/gi) || []).length;
    if (enc > 5) { res.score += Math.min(enc * 3, 20); res.signals.push('heavy_encoding'); }

    if (url.protocol === 'http:') { res.score += 10; res.signals.push('no_https'); }

    const tld = parts.slice(-1)[0];
    if (SUSP_TLDS.has(tld)) { res.score += 15; res.signals.push('suspicious_tld'); }
    if (SAFE_TLDS.has(tld) || SAFE_TLDS.has(parts.slice(-2).join('.'))) { res.score = Math.max(0, res.score - 20); res.signals.push('trusted_tld'); }

    const dashes = (host.match(/-/g) || []).length;
    if (dashes >= 3) { res.score += Math.min(dashes * 5, 15); res.signals.push('many_dashes'); }

    if (urlStr.includes('@')) { res.score += 25; res.signals.push('at_symbol'); }
    if (path.includes('//')) { res.score += 10; res.signals.push('double_slash'); }

    res.score = Math.max(0, Math.min(res.score, 100));
    res.confidence = res.score;
    res.label = res.score >= 60 ? 'phishing' : res.score >= 35 ? 'suspicious' : res.score >= 15 ? 'uncertain' : 'safe';
    return res;
  }

  async function checkSafeBrowsing(urlStr) {
    if (!S.safeBrowsingKey) return null;
    try {
      const resp = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${S.safeBrowsingKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'shieldscan', clientVersion: '2.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'], threatEntryTypes: ['URL'], threatEntries: [{ url: urlStr }]
          }
        })
      });
      const data = await resp.json();
      if (data.matches?.length) { return { flagged: true, threatType: data.matches[0].threatType }; }
      return { flagged: false };
    } catch { return null; }
  }

  // ══════════════════════════════════════════════════════════════
  // SCAN ORCHESTRATION
  // ══════════════════════════════════════════════════════════════
  async function startScan() {
    if (!S.enabled) return;
    const imgs = getEligibleImages();
    const txts = getEligibleTexts();
    const links = getEligibleLinks();

    for (let i = 0; i < imgs.length; i += CFG.batchSize) await Promise.all(imgs.slice(i, i + CFG.batchSize).map(scanImage));
    for (const el of txts) scanText(el);
    await Promise.all(links.map(scanLink));

    updateSummaryBar();
    startObserver();
    notifyBg();
  }

  function getEligibleImages() {
    return Array.from(document.querySelectorAll('img')).filter(img => {
      if (img.dataset.ssV2) return false;
      const w = img.naturalWidth || img.width; const h = img.naturalHeight || img.height;
      return w >= CFG.imageMinSize && h >= CFG.imageMinSize;
    });
  }

  function getEligibleTexts() {
    const seen = new Set(), res = [];
    for (const tag of CFG.textTags) for (const el of document.querySelectorAll(tag)) {
      if (el.dataset.ssV2 || seen.has(el)) continue;
      const words = (el.innerText || el.textContent || '').trim().split(/\s+/).filter(Boolean);
      if (words.length < CFG.textMinWords) continue;
      if (res.some(r => r.contains(el))) continue;
      seen.add(el); res.push(el);
    }
    return res;
  }

  function getEligibleLinks() {
    return Array.from(document.querySelectorAll('a[href]')).filter(a => {
      if (a.dataset.ssV2) return false;
      const href = a.href;
      return href && (href.startsWith('http') || href.startsWith('https'));
    }).slice(0, 200); // cap at 200 links
  }

  // ══════════════════════════════════════════════════════════════
  // SCAN HANDLERS
  // ══════════════════════════════════════════════════════════════
  async function scanImage(img) {
    img.dataset.ssV2 = '1'; S.imagesScanned++;
    if (!img.complete) await new Promise(r => { img.onload = r; setTimeout(r, 2000); });
    const res = await analyzeImage(img);
    if (res.label === 'skip') return;
    res.src = img.src;
    if (res.score >= S.minScore) {
      attachImgBadge(img, res); S.flaggedImages++;
      S.imageResults.push(res);
    }
  }

  function scanText(el) {
    el.dataset.ssV2 = '1'; S.textsScanned++;
    const text = el.innerText || el.textContent || '';
    if (text.trim().length < CFG.textMinLength) return;
    const res = analyzeText(text);
    if (res.label === 'skip') return;
    if (res.score >= S.minScore) {
      attachTextBadge(el, res); S.flaggedTexts++;
      S.textResults.push(res);
    }
  }

  async function scanLink(a) {
    a.dataset.ssV2 = '1'; S.linksScanned++;
    const res = analyzeURL(a.href);

    // Safe Browsing check
    if (S.safeBrowsingKey && res.score < 60) {
      const sb = await checkSafeBrowsing(a.href);
      if (sb && sb.flagged) { res.score = Math.max(res.score, 80); res.signals.push('safe_browsing_hit'); res.label = 'phishing'; }
    }

    if (res.score >= S.minScore && res.label !== 'safe') {
      attachLinkBadge(a, res); S.flaggedLinks++;
      S.linkResults.push(res);
      // Show full-page phishing warning for high-confidence hits
      if (res.label === 'phishing' && res.score >= 75) showPhishingWarning(a.href, res);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // BADGE RENDERING
  // ══════════════════════════════════════════════════════════════
  function colorClass(label) {
    return { likely_ai: 'danger', possibly_ai: 'warning', uncertain: 'info', likely_human: 'safe', phishing: 'danger', suspicious: 'warning' }[label] || 'info';
  }

  function attachImgBadge(img, res) {
    let wrap = img.parentElement;
    if (!wrap || getComputedStyle(wrap).position === 'static') {
      const nw = document.createElement('span'); nw.className = 'ss-img-wrapper';
      img.parentNode.insertBefore(nw, img); nw.appendChild(img); wrap = nw;
    } else { wrap.style.position = 'relative'; }
    const cl = colorClass(res.label);
    const b = document.createElement('span');
    b.className = `ss-badge ss-img-badge ss-badge-${cl}`;
    b.innerHTML = `<span class="ss-dot"></span>${res.confidence}% ${T(res.label === 'likely_ai' ? 'likely_ai' : res.label === 'possibly_ai' ? 'possibly_ai' : 'uncertain')}`;
    b.onclick = e => { e.stopPropagation(); e.preventDefault(); showTip(b, res, 'image'); };
    wrap.appendChild(b);
  }

  function attachTextBadge(el, res) {
    const cl = colorClass(res.label);
    const b = document.createElement('span');
    b.className = `ss-text-badge ss-badge-${cl}`;
    b.style.cssText = 'display:inline-flex!important;align-items:center!important;gap:5px!important;margin-bottom:6px!important;';
    b.innerHTML = `<span class="ss-dot"></span>${T('label_' + res.label)} · ${res.confidence}%`;
    b.onclick = e => { e.stopPropagation(); showTip(b, res, 'text'); };
    el.insertAdjacentElement('beforebegin', b);
  }

  function attachLinkBadge(a, res) {
    const cl = colorClass(res.label);
    const b = document.createElement('span');
    b.className = `ss-badge ss-badge-${cl}`;
    b.style.cssText = 'position:relative;display:inline-flex;align-items:center;gap:4px;margin-left:4px;vertical-align:middle;';
    b.innerHTML = `<span class="ss-dot"></span>${T(res.label)}`;
    b.onclick = e => { e.stopPropagation(); e.preventDefault(); showTip(b, res, 'url'); };
    a.insertAdjacentElement('afterend', b);
  }

  // ══════════════════════════════════════════════════════════════
  // TOOLTIP
  // ══════════════════════════════════════════════════════════════
  function showTip(anchor, res, type) {
    removeTip();
    const cl = colorClass(res.label);
    const typeTitle = type === 'image' ? T('img_analysis') : type === 'text' ? T('txt_analysis') : T('url_analysis');
    const sigTags = (res.signals || []).map(s => `<span class="ss-signal-tag">${SN(s)}</span>`).join('');
    const extraInfo = type === 'url' && res.url ? `<div style="font-size:10px;color:#475569;margin-top:6px;word-break:break-all;font-family:monospace;">${res.url.slice(0, 60)}${res.url.length > 60 ? '…' : ''}</div>` : '';

    const tip = document.createElement('div');
    tip.className = 'ss-tooltip'; tip.id = 'ss-active-tip';
    tip.innerHTML = `
      <div class="ss-tooltip-header">
        <span class="ss-tooltip-title">${typeTitle}</span>
        <button class="ss-tooltip-close" id="ss-tip-x">✕</button>
      </div>
      <div class="ss-tooltip-score-row">
        <div>
          <div class="ss-tooltip-score ss-score-${cl}">${res.confidence}%</div>
          <div style="font-size:11px;color:#64748b;margin-top:2px;">${T('ai_prob')}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:12px;font-weight:600;color:#e2e8f0;">${T('label_' + res.label) || res.label}</div>
          <div style="font-size:10px;color:#475569;margin-top:2px;">${(res.signals || []).length} ${T('signals')}</div>
        </div>
      </div>
      <div class="ss-bar-track"><div class="ss-bar-fill ss-bar-${cl}" style="width:${res.confidence}%"></div></div>
      ${extraInfo}
      ${sigTags ? `<div class="ss-signals-label">${T('signals')}</div>${sigTags}` : ''}
      <div class="ss-tooltip-footer">${T('footer')}</div>
    `;
    document.body.appendChild(tip); S.activeTooltip = tip;

    const rect = anchor.getBoundingClientRect();
    let top = rect.bottom + window.scrollY + 6, left = rect.left + window.scrollX;
    if (left + 260 > window.innerWidth - 10) left = window.innerWidth - 270;
    if (top + 240 > window.scrollY + window.innerHeight) top = rect.top + window.scrollY - 246;
    tip.style.cssText += `;top:${top}px;left:${left}px;`;

    document.getElementById('ss-tip-x').onclick = removeTip;
    setTimeout(() => document.addEventListener('click', removeTipOut, { once: true }), 10);
  }

  function removeTip() { if (S.activeTooltip) { S.activeTooltip.remove(); S.activeTooltip = null; } }
  function removeTipOut(e) { if (S.activeTooltip && !S.activeTooltip.contains(e.target)) removeTip(); }

  // ══════════════════════════════════════════════════════════════
  // PHISHING WARNING OVERLAY
  // ══════════════════════════════════════════════════════════════
  function showPhishingWarning(url, res) {
    if (document.getElementById('ss-phish-warn')) return;
    const ov = document.createElement('div');
    ov.id = 'ss-phish-warn';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.85);display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;';
    ov.innerHTML = `
      <div style="background:#1e1e2e;border:1px solid rgba(248,113,113,0.3);border-radius:16px;padding:32px 36px;max-width:440px;width:90%;text-align:center;">
        <div style="font-size:40px;margin-bottom:16px;">🚨</div>
        <div style="font-size:20px;font-weight:700;color:#f87171;margin-bottom:12px;">${T('phish_title')}</div>
        <div style="font-size:13px;color:#94a3b8;line-height:1.7;margin-bottom:8px;">${T('phish_body')}</div>
        <div style="font-size:11px;font-family:monospace;color:#475569;background:#0f0f1a;padding:8px 12px;border-radius:6px;margin:12px 0 20px;word-break:break-all;">${url.slice(0, 80)}${url.length > 80 ? '…' : ''}</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="ss-phish-back" style="background:#4f46e5;color:#fff;border:none;padding:10px 20px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;">${T('phish_back')}</button>
          <button id="ss-phish-proceed" style="background:transparent;color:#64748b;border:1px solid rgba(255,255,255,0.1);padding:10px 20px;border-radius:8px;font-size:13px;cursor:pointer;">${T('phish_proceed')}</button>
        </div>
        <div style="font-size:10px;color:#334155;margin-top:14px;">ShieldScan · Score: ${res.score}% · ${(res.signals || []).length} signals</div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById('ss-phish-back').onclick = () => history.back();
    document.getElementById('ss-phish-proceed').onclick = () => ov.remove();
  }

  // ══════════════════════════════════════════════════════════════
  // SUMMARY BAR
  // ══════════════════════════════════════════════════════════════
  function updateSummaryBar() {
    const total = S.flaggedImages + S.flaggedTexts + S.flaggedLinks;
    if (total === 0) return;
    let bar = document.getElementById('ss-summary-bar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'ss-summary-bar'; document.body.prepend(bar); }
    bar.innerHTML = `
      <span class="ss-bar-logo">🛡 ShieldScan</span>
      <span class="ss-bar-sep">|</span>
      <span class="ss-bar-item"><span style="color:#f87171">●</span><span class="ss-bar-count">${S.flaggedImages}</span> ${T('sum_images')}</span>
      <span class="ss-bar-sep">|</span>
      <span class="ss-bar-item"><span style="color:#fbbf24">●</span><span class="ss-bar-count">${S.flaggedTexts}</span> ${T('sum_texts')}</span>
      ${S.flaggedLinks > 0 ? `<span class="ss-bar-sep">|</span><span class="ss-bar-item"><span style="color:#f87171">●</span><span class="ss-bar-count">${S.flaggedLinks}</span> ${T('sum_phishing')}</span>` : ''}
      <span class="ss-bar-sep">|</span>
      <span style="color:#475569">${S.imagesScanned} imgs + ${S.textsScanned} texts + ${S.linksScanned} links ${T('sum_scanned')}</span>
      <button class="ss-bar-close" id="ss-bar-x">✕</button>
    `;
    requestAnimationFrame(() => bar.classList.add('ss-visible'));
    document.getElementById('ss-bar-x').onclick = () => { bar.classList.remove('ss-visible'); setTimeout(() => bar.remove(), 300); };
  }

  // ══════════════════════════════════════════════════════════════
  // MUTATION OBSERVER (SPA support)
  // ══════════════════════════════════════════════════════════════
  function startObserver() {
    if (S.observer) return;
    S.observer = new MutationObserver(muts => {
      if (!S.enabled) return;
      for (const m of muts) for (const node of m.addedNodes) {
        if (node.nodeType !== 1) continue;
        const imgs = [...(node.tagName === 'IMG' ? [node] : []), ...(node.querySelectorAll?.('img') ?? [])];
        imgs.filter(img => !img.dataset.ssV2 && (img.naturalWidth || img.width) >= CFG.imageMinSize).forEach(scanImage);
        if (CFG.textTags.includes(node.tagName?.toLowerCase()) && !node.dataset.ssV2) scanText(node);
        const links = [...(node.tagName === 'A' ? [node] : []), ...(node.querySelectorAll?.('a[href]') ?? [])];
        links.filter(a => !a.dataset.ssV2 && a.href?.startsWith('http')).forEach(scanLink);
      }
    });
    S.observer.observe(document.body, { childList: true, subtree: true });
  }

  // ══════════════════════════════════════════════════════════════
  // CLEANUP
  // ══════════════════════════════════════════════════════════════
  function removeAll() {
    document.querySelectorAll('.ss-badge,.ss-text-badge').forEach(b => b.remove());
    document.getElementById('ss-summary-bar')?.remove();
    document.getElementById('ss-phish-warn')?.remove();
    document.querySelectorAll('[data-ss-v2]').forEach(el => delete el.dataset.ssV2);
    Object.assign(S, { flaggedImages: 0, flaggedTexts: 0, flaggedLinks: 0, imagesScanned: 0, textsScanned: 0, linksScanned: 0, imageResults: [], textResults: [], linkResults: [] });
    removeTip();
  }

  // ══════════════════════════════════════════════════════════════
  // BACKGROUND COMMS
  // ══════════════════════════════════════════════════════════════
  function notifyBg() {
    chrome.runtime.sendMessage({
      action: 'scanComplete', stats: {
        imagesScanned: S.imagesScanned, textsScanned: S.textsScanned, linksScanned: S.linksScanned,
        flaggedImages: S.flaggedImages, flaggedTexts: S.flaggedTexts, flaggedLinks: S.flaggedLinks,
        imageResults: S.imageResults, textResults: S.textResults, linkResults: S.linkResults,
        url: location.href, title: document.title, timestamp: Date.now()
      }
    }).catch(() => { });
  }

})();