// ShieldScan — i18n / Language Support
// Supports: English (en), Hindi (hi)

const I18N = {
  en: {
    // Badge labels
    badge_likely_ai: 'Likely AI',
    badge_possibly_ai: 'Possibly AI',
    badge_uncertain: 'Uncertain',
    badge_phishing: 'Phishing',
    badge_suspicious: 'Suspicious URL',

    // Tooltip
    tooltip_image_title: 'Image Analysis',
    tooltip_text_title: 'Text Analysis',
    tooltip_url_title: 'URL Analysis',
    tooltip_ai_prob: 'AI probability',
    tooltip_signals: 'Detection signals',
    tooltip_footer: 'ShieldScan · Heuristic analysis · Not 100% accurate',

    // Signal names
    signal_uniform_noise: 'Uniform noise',
    signal_compact_palette: 'Compact palette',
    signal_smooth_edges: 'Smooth edges',
    signal_edge_anomalies: 'Edge anomalies',
    signal_frequency_artifacts: 'Frequency artifacts',
    signal_high_symmetry: 'High symmetry',
    signal_regular_texture: 'Regular texture',
    signal_uniform_sentences: 'Uniform sentences',
    signal_ai_phrases: 'AI phrases detected',
    signal_low_lexical_diversity: 'Low lexical diversity',
    signal_passive_overuse: 'Passive voice overuse',
    signal_low_burstiness: 'Low burstiness',
    signal_ip_hostname: 'IP address domain',
    signal_deep_subdomain: 'Deep subdomain',
    signal_homoglyph_domain: 'Homoglyph domain',
    signal_brand_in_subdomain: 'Brand in subdomain',
    signal_long_url: 'Unusually long URL',
    signal_suspicious_path: 'Suspicious path keywords',
    signal_heavy_encoding: 'Heavy URL encoding',
    signal_no_https: 'No HTTPS',
    signal_suspicious_tld: 'Suspicious TLD',
    signal_trusted_tld: 'Trusted TLD',
    signal_many_dashes: 'Many dashes in domain',
    signal_at_symbol: 'At-symbol in URL',
    signal_double_slash: 'Double-slash redirect',
    signal_long_query: 'Long query string',

    // Summary bar
    summary_ai_images: 'AI images flagged',
    summary_ai_texts: 'AI text blocks flagged',
    summary_scanned: 'scanned',
    summary_phishing: 'phishing links',

    // Labels
    label_likely_ai: 'Likely AI-generated',
    label_possibly_ai: 'Possibly AI-generated',
    label_uncertain: 'Uncertain',
    label_likely_human: 'Likely human',
    label_phishing: 'Phishing site',
    label_suspicious: 'Suspicious URL',
    label_safe: 'Safe',

    // Phishing warning
    phish_warning_title: 'Phishing site detected',
    phish_warning_body: 'This URL matches known phishing patterns. Do not enter your credentials.',
    phish_proceed: 'I understand the risk',
    phish_go_back: 'Go back to safety',

    // Popup
    popup_on: 'On',
    popup_off: 'Off',
    popup_scanning: 'Scanning...',
    popup_done: 'Scan complete',
    popup_no_data: 'No scan data yet',
    popup_rescan: 'Re-scan',
    popup_scan_now: 'Scan page now',
    popup_export: 'Export PDF',
    popup_sensitivity: 'Sensitivity threshold',
    popup_history: 'Scan history',
    popup_settings: 'Settings',
    popup_ai_images: 'AI images',
    popup_ai_texts: 'AI text blocks',
    popup_phishing: 'Phishing links',
    popup_scanned: 'Items scanned',
  },

  hi: {
    // Badge labels
    badge_likely_ai: 'AI निर्मित',
    badge_possibly_ai: 'शायद AI',
    badge_uncertain: 'अनिश्चित',
    badge_phishing: 'फ़िशिंग',
    badge_suspicious: 'संदिग्ध लिंक',

    // Tooltip
    tooltip_image_title: 'छवि विश्लेषण',
    tooltip_text_title: 'पाठ विश्लेषण',
    tooltip_url_title: 'URL विश्लेषण',
    tooltip_ai_prob: 'AI संभावना',
    tooltip_signals: 'पहचान संकेत',
    tooltip_footer: 'ShieldScan · अनुमानित विश्लेषण · 100% सटीक नहीं',

    // Signal names
    signal_uniform_noise: 'एकसमान शोर',
    signal_compact_palette: 'सीमित रंग पैलेट',
    signal_smooth_edges: 'अत्यधिक चिकनी किनारियां',
    signal_edge_anomalies: 'किनारे की विसंगतियां',
    signal_frequency_artifacts: 'आवृत्ति कलाकृतियां',
    signal_high_symmetry: 'उच्च समरूपता',
    signal_regular_texture: 'नियमित बनावट',
    signal_uniform_sentences: 'एकसमान वाक्य',
    signal_ai_phrases: 'AI वाक्यांश पाए गए',
    signal_low_lexical_diversity: 'कम शाब्दिक विविधता',
    signal_passive_overuse: 'अत्यधिक कर्मवाच्य',
    signal_low_burstiness: 'कम विस्फोटकता',
    signal_ip_hostname: 'IP पता डोमेन',
    signal_deep_subdomain: 'गहरा उप-डोमेन',
    signal_homoglyph_domain: 'मिलता-जुलता डोमेन',
    signal_brand_in_subdomain: 'उप-डोमेन में ब्रांड',
    signal_long_url: 'असामान्य रूप से लंबा URL',
    signal_suspicious_path: 'संदिग्ध पथ कीवर्ड',
    signal_heavy_encoding: 'भारी URL एन्कोडिंग',
    signal_no_https: 'HTTPS नहीं है',
    signal_suspicious_tld: 'संदिग्ध TLD',
    signal_trusted_tld: 'विश्वसनीय TLD',
    signal_many_dashes: 'डोमेन में कई डैश',
    signal_at_symbol: 'URL में @ चिन्ह',
    signal_double_slash: 'डबल-स्लैश रीडायरेक्ट',
    signal_long_query: 'लंबी क्वेरी स्ट्रिंग',

    // Summary bar
    summary_ai_images: 'AI छवियां चिह्नित',
    summary_ai_texts: 'AI टेक्स्ट ब्लॉक चिह्नित',
    summary_scanned: 'स्कैन किए गए',
    summary_phishing: 'फ़िशिंग लिंक',

    // Labels
    label_likely_ai: 'AI निर्मित (संभावित)',
    label_possibly_ai: 'AI निर्मित (संभव)',
    label_uncertain: 'अनिश्चित',
    label_likely_human: 'मानव निर्मित (संभावित)',
    label_phishing: 'फ़िशिंग साइट',
    label_suspicious: 'संदिग्ध URL',
    label_safe: 'सुरक्षित',

    // Phishing warning
    phish_warning_title: 'फ़िशिंग साइट का पता चला',
    phish_warning_body: 'यह URL ज्ञात फ़िशिंग पैटर्न से मेल खाता है। अपना पासवर्ड या बैंक विवरण न दें।',
    phish_proceed: 'मैं जोखिम समझता हूं',
    phish_go_back: 'सुरक्षित वापस जाएं',

    // Popup
    popup_on: 'चालू',
    popup_off: 'बंद',
    popup_scanning: 'स्कैन हो रहा है...',
    popup_done: 'स्कैन पूर्ण',
    popup_no_data: 'अभी कोई डेटा नहीं',
    popup_rescan: 'पुनः स्कैन',
    popup_scan_now: 'अभी स्कैन करें',
    popup_export: 'PDF निर्यात',
    popup_sensitivity: 'संवेदनशीलता सीमा',
    popup_history: 'स्कैन इतिहास',
    popup_settings: 'सेटिंग्स',
    popup_ai_images: 'AI छवियां',
    popup_ai_texts: 'AI टेक्स्ट',
    popup_phishing: 'फ़िशिंग लिंक',
    popup_scanned: 'स्कैन किए गए',
  }
};

// ── Hindi AI phrase database (for text analysis) ──────────────
const HINDI_AI_PHRASES = [
  'यह ध्यान देने योग्य है',
  'यह महत्वपूर्ण है कि',
  'इसके अलावा',
  'इसके साथ ही',
  'निष्कर्ष में',
  'सारांश में',
  'यह कहना उचित होगा',
  'इस संदर्भ में',
  'विस्तार से जानें',
  'समग्र रूप से',
  'व्यापक दृष्टिकोण',
  'बहुआयामी',
  'सूक्ष्म',
  'महत्वपूर्ण',
];

function t(key, lang) {
  const locale = lang || 'en';
  const strings = I18N[locale] || I18N.en;
  return strings[key] || I18N.en[key] || key;
}

if (typeof module !== 'undefined') module.exports = { I18N, HINDI_AI_PHRASES, t };