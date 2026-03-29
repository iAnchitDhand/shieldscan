// ============================================================
// ShieldScan — Phishing Detection Engine v2
// URL feature extraction + heuristic classifier
// + Google Safe Browsing API integration
// ============================================================

const PhishingEngine = (() => {

  // ── Known safe TLDs that rarely host phishing ──────────────
  const SAFE_TLDS = new Set(['gov', 'edu', 'mil', 'gov.in', 'ac.in', 'nic.in']);

  // ── Homoglyph / typosquat map ──────────────────────────────
  const HOMOGLYPHS = {
    '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's',
    '@': 'a', 'vv': 'w', 'rn': 'm', 'cl': 'd', 'ii': 'u'
  };

  // ── High-value brand targets commonly spoofed ──────────────
  const BRAND_KEYWORDS = [
    'paypal', 'paytm', 'phonepe', 'googl', 'google', 'microsoft', 'amazon',
    'flipkart', 'hdfc', 'sbi', 'icici', 'axis', 'kotak', 'ubi', 'pnb',
    'netbank', 'netbanking', 'icloud', 'apple', 'facebook', 'instagram',
    'whatsapp', 'telegram', 'twitter', 'linkedin', 'netflix', 'airtel',
    'jio', 'bsnl', 'irctc', 'uidai', 'aadhar', 'aadhaar', 'incometax',
    'epfo', 'ration', 'digilocker', 'cowin', 'vaccine'
  ];

  // ── Suspicious keywords in URLs ───────────────────────────
  const SUSPICIOUS_WORDS = [
    'login', 'signin', 'sign-in', 'verify', 'verification', 'secure',
    'account', 'update', 'confirm', 'password', 'credential', 'banking',
    'wallet', 'payment', 'transfer', 'reward', 'prize', 'winner', 'lucky',
    'free', 'offer', 'deal', 'click', 'urgent', 'alert', 'suspended',
    'limited', 'expire', 'kyc', 'otp', 'pin', 'cvv', 'card'
  ];

  // ── Main URL analysis ──────────────────────────────────────
  function analyzeURL(urlString) {
    const result = {
      score: 0,
      signals: [],
      label: 'safe',
      confidence: 0,
      details: {}
    };

    let url;
    try {
      url = new URL(urlString);
    } catch {
      return result;
    }

    const hostname = url.hostname.toLowerCase();
    const fullUrl = urlString.toLowerCase();
    const path = url.pathname.toLowerCase();

    // ── Feature 1: IP address as hostname ────────────────────
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      result.score += 35;
      result.signals.push('ip_hostname');
    }

    // ── Feature 2: Subdomain depth ────────────────────────────
    const parts = hostname.split('.');
    const subdomainDepth = parts.length - 2;
    if (subdomainDepth >= 3) {
      result.score += Math.min(subdomainDepth * 8, 25);
      result.signals.push('deep_subdomain');
      result.details.subdomainDepth = subdomainDepth;
    }

    // ── Feature 3: Homoglyph / lookalike domain ───────────────
    let normalizedHost = hostname;
    for (const [fake, real] of Object.entries(HOMOGLYPHS)) {
      normalizedHost = normalizedHost.replaceAll(fake, real);
    }
    const homoglyphHit = BRAND_KEYWORDS.find(b =>
      normalizedHost !== hostname && normalizedHost.includes(b)
    );
    if (homoglyphHit) {
      result.score += 40;
      result.signals.push('homoglyph_domain');
      result.details.brandTarget = homoglyphHit;
    }

    // ── Feature 4: Brand name in wrong domain ─────────────────
    const brandInSubdomain = BRAND_KEYWORDS.find(b => {
      if (!hostname.includes(b)) return false;
      // If brand is in subdomain but not the registered domain, suspicious
      const registeredDomain = parts.slice(-2).join('.');
      return !registeredDomain.includes(b);
    });
    if (brandInSubdomain && !homoglyphHit) {
      result.score += 30;
      result.signals.push('brand_in_subdomain');
      result.details.brandTarget = brandInSubdomain;
    }

    // ── Feature 5: URL length ─────────────────────────────────
    if (urlString.length > 100) {
      result.score += Math.min(Math.floor((urlString.length - 100) / 20) * 5, 20);
      result.signals.push('long_url');
    }

    // ── Feature 6: Suspicious path keywords ──────────────────
    const suspiciousPathHits = SUSPICIOUS_WORDS.filter(w => path.includes(w));
    if (suspiciousPathHits.length >= 2) {
      result.score += Math.min(suspiciousPathHits.length * 6, 25);
      result.signals.push('suspicious_path');
      result.details.pathKeywords = suspiciousPathHits.slice(0, 3);
    }

    // ── Feature 7: Encoded characters in URL ─────────────────
    const encodedCount = (urlString.match(/%[0-9a-f]{2}/gi) || []).length;
    if (encodedCount > 5) {
      result.score += Math.min(encodedCount * 3, 20);
      result.signals.push('heavy_encoding');
    }

    // ── Feature 8: HTTP (not HTTPS) ──────────────────────────
    if (url.protocol === 'http:') {
      result.score += 10;
      result.signals.push('no_https');
    }

    // ── Feature 9: Suspicious TLD ─────────────────────────────
    const tld = parts.slice(-1)[0];
    const suspiciousTLDs = ['xyz', 'tk', 'ml', 'ga', 'cf', 'gq', 'pw', 'top', 'click', 'download', 'zip', 'cc'];
    if (suspiciousTLDs.includes(tld)) {
      result.score += 15;
      result.signals.push('suspicious_tld');
      result.details.tld = tld;
    }

    // ── Feature 10: Trusted TLD bonus (reduce score) ──────────
    const fullTld = parts.slice(-2).join('.');
    if (SAFE_TLDS.has(tld) || SAFE_TLDS.has(fullTld)) {
      result.score = Math.max(0, result.score - 20);
      result.signals.push('trusted_tld');
    }

    // ── Feature 11: Dash count in domain ─────────────────────
    const dashCount = (hostname.match(/-/g) || []).length;
    if (dashCount >= 3) {
      result.score += Math.min(dashCount * 5, 15);
      result.signals.push('many_dashes');
    }

    // ── Feature 12: @ symbol in URL (redirect trick) ─────────
    if (urlString.includes('@')) {
      result.score += 25;
      result.signals.push('at_symbol');
    }

    // ── Feature 13: Double slash redirect ────────────────────
    if (path.includes('//')) {
      result.score += 10;
      result.signals.push('double_slash');
    }

    // ── Feature 14: Query string abuse ────────────────────────
    const qLen = url.search.length;
    if (qLen > 200) {
      result.score += 10;
      result.signals.push('long_query');
    }

    // Clamp to 0–100
    result.score = Math.max(0, Math.min(result.score, 100));
    result.confidence = result.score;

    if (result.score >= 60) result.label = 'phishing';
    else if (result.score >= 35) result.label = 'suspicious';
    else if (result.score >= 15) result.label = 'uncertain';
    else result.label = 'safe';

    return result;
  }

  // ── Safe Browsing API check ────────────────────────────────
  async function checkSafeBrowsing(url, apiKey) {
    if (!apiKey) return null;
    try {
      const resp = await fetch(
        `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client: { clientId: 'shieldscan', clientVersion: '2.0' },
            threatInfo: {
              threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
              platformTypes: ['ANY_PLATFORM'],
              threatEntryTypes: ['URL'],
              threatEntries: [{ url }]
            }
          })
        }
      );
      const data = await resp.json();
      if (data.matches && data.matches.length > 0) {
        return { flagged: true, threatType: data.matches[0].threatType };
      }
      return { flagged: false };
    } catch {
      return null;
    }
  }

  function getLabelText(label) {
    switch (label) {
      case 'phishing': return 'Phishing site';
      case 'suspicious': return 'Suspicious URL';
      case 'uncertain': return 'Unverified link';
      default: return 'Safe';
    }
  }

  return { analyzeURL, checkSafeBrowsing, getLabelText };
})();

if (typeof module !== 'undefined') module.exports = PhishingEngine;