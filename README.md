# ShieldScan — AI Content Detector
### Chrome/Edge Browser Extension

Scans every webpage you visit for AI-generated images and text, badging them with a confidence score in real time.

---

## Installation (Developer Mode — no store needed)

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (toggle, top-right)
3. Click **Load unpacked**
4. Select the `shieldscan/` folder
5. The ShieldScan shield icon appears in your toolbar — done!

> Works on Chrome 88+, Edge 88+, Brave, and any Chromium browser.

---

## How it works

### Image Detection (6 signals)
| Signal | What it detects |
|---|---|
| Uniform noise | GAN images have suspiciously uniform noise texture |
| Compact palette | AI images use fewer unique colors than photos |
| Smooth edges | AI-generated images have unnaturally smooth gradients |
| Edge anomalies | Artifacts at region boundaries |
| Frequency artifacts | 8×8 block discontinuities (upscaling/compression artifacts) |
| High symmetry | AI faces are often near-perfectly symmetric |
| Regular texture | AI textures repeat in statistical ways |

### Text Detection (5 signals)
| Signal | What it detects |
|---|---|
| Uniform sentences | AI produces sentences of suspiciously uniform length |
| AI phrases | "it is worth noting", "furthermore", "delve into", etc. |
| Low lexical diversity | AI reuses the same words more than humans |
| Passive overuse | AI over-relies on passive voice constructions |
| Low burstiness | Human text has bursty word reuse; AI does not |

### Confidence levels
- 🔴 **Likely AI** (≥70%) — Red badge
- 🟡 **Possibly AI** (40–69%) — Amber badge  
- 🔵 **Uncertain** (20–39%) — Blue badge

---

## Usage

- **Badges** appear automatically on images and text blocks above the threshold
- **Click any badge** for a detailed tooltip showing signals detected
- **Popup** (click toolbar icon) shows full page stats, scan history, and settings
- **Sensitivity slider** — raise threshold to reduce false positives
- **Re-scan** — rescans after dynamic content loads (great for news sites, social media)

---

## Project structure

```
shieldscan/
├── manifest.json       Chrome extension manifest (v3)
├── content.js          Page scanner — runs on every tab
├── background.js       Service worker — stores stats, updates badge
├── badge.css           All overlay + badge styles
├── popup.html          Extension popup UI
├── popup.js            Popup logic
├── lib/
│   └── engine.js       Standalone AI detection engine (reference)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Hackathon pitch notes

**Problem**: India had 11.28 lakh cybercrime complaints in 2023. Deepfake fraud and AI-generated misinformation cost Indian users ₹1,750 crore. There is no free, real-time browser tool to detect this.

**Solution**: ShieldScan runs entirely locally — no server, no data sent anywhere, no privacy risk. Every image and text block on a page is scanned using multi-signal heuristic analysis.

**Innovation**: 
- 7-signal image analysis including frequency-domain artifact detection
- 5-signal NLP text analysis including burstiness scoring
- Works offline, zero latency, zero cost

**Future roadmap**:
- Replace heuristic image engine with a quantized EfficientNet-B0 ONNX model
- Add phishing URL detection via Safe Browsing API
- Hindi + regional language AI phrase database
- Export report as PDF

---