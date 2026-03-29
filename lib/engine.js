// ============================================================
// ShieldScan — AI Detection Engine
// Heuristic + statistical analysis for images and text
// ============================================================

const ShieldScanEngine = (() => {

  // ── Image Analysis ──────────────────────────────────────────

  async function analyzeImage(imgElement) {
    return new Promise((resolve) => {
      const result = {
        score: 0,
        signals: [],
        label: 'unknown',
        confidence: 0
      };

      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Clamp canvas size for performance
        const MAX = 256;
        const w = Math.min(imgElement.naturalWidth || imgElement.width || 100, MAX);
        const h = Math.min(imgElement.naturalHeight || imgElement.height || 100, MAX);

        if (w < 20 || h < 20) {
          resolve({ score: 0, signals: ['too_small'], label: 'skip', confidence: 0 });
          return;
        }

        canvas.width = w;
        canvas.height = h;

        // Draw cross-origin safely
        try {
          ctx.drawImage(imgElement, 0, 0, w, h);
        } catch (e) {
          resolve({ score: 0, signals: ['cross_origin'], label: 'skip', confidence: 0 });
          return;
        }

        const imageData = ctx.getImageData(0, 0, w, h);
        const pixels = imageData.data;

        // ── Signal 1: Noise uniformity (GAN images are suspiciously smooth) ──
        const noiseScore = analyzeNoiseUniformity(pixels, w, h);
        if (noiseScore.isUniform) {
          result.score += 25;
          result.signals.push('uniform_noise');
        }

        // ── Signal 2: Color palette compactness (AI tends to reduce palette) ──
        const paletteScore = analyzeColorPalette(pixels);
        if (paletteScore.isCompact) {
          result.score += 20;
          result.signals.push('compact_palette');
        }

        // ── Signal 3: Edge sharpness vs smooth gradients (GAN hallmark) ──
        const edgeScore = analyzeEdgePattern(pixels, w, h);
        if (edgeScore.tooSmooth) {
          result.score += 20;
          result.signals.push('smooth_edges');
        }
        if (edgeScore.sharpAnomalies) {
          result.score += 15;
          result.signals.push('edge_anomalies');
        }

        // ── Signal 4: Frequency domain proxy (block artifact detection) ──
        const freqScore = analyzeFrequencyProxy(pixels, w, h);
        if (freqScore.hasArtifacts) {
          result.score += 20;
          result.signals.push('frequency_artifacts');
        }

        // ── Signal 5: Symmetry score (faces from GANs are often too symmetric) ──
        const symScore = analyzeSymmetry(pixels, w, h);
        if (symScore.highSymmetry) {
          result.score += 15;
          result.signals.push('high_symmetry');
        }

        // ── Signal 6: Texture regularity ──
        const texScore = analyzeTexture(pixels, w, h);
        if (texScore.tooRegular) {
          result.score += 15;
          result.signals.push('regular_texture');
        }

        // Normalize to 0–100
        result.score = Math.min(result.score, 100);
        result.confidence = result.score;
        result.label = getLabel(result.score);
        result.palette = paletteScore;
        result.noise = noiseScore;

        resolve(result);
      } catch (err) {
        resolve({ score: 0, signals: ['error'], label: 'skip', confidence: 0 });
      }
    });
  }

  function analyzeNoiseUniformity(pixels, w, h) {
    // Measure local variance across grid cells
    const cellSize = 16;
    const variances = [];
    for (let cy = 0; cy < h - cellSize; cy += cellSize) {
      for (let cx = 0; cx < w - cellSize; cx += cellSize) {
        const vals = [];
        for (let dy = 0; dy < cellSize; dy++) {
          for (let dx = 0; dx < cellSize; dx++) {
            const idx = ((cy + dy) * w + (cx + dx)) * 4;
            const gray = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
            vals.push(gray);
          }
        }
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
        variances.push(variance);
      }
    }
    if (variances.length === 0) return { isUniform: false, value: 0 };
    const avgVar = variances.reduce((a, b) => a + b, 0) / variances.length;
    const varOfVar = variances.reduce((a, b) => a + (b - avgVar) ** 2, 0) / variances.length;
    // AI images have low variance-of-variance (uniform smoothness across image)
    const normalizedVoV = varOfVar / (avgVar + 1);
    return { isUniform: normalizedVoV < 15, value: normalizedVoV };
  }

  function analyzeColorPalette(pixels) {
    const colorBuckets = new Set();
    for (let i = 0; i < pixels.length; i += 4) {
      // Quantize to 5-bit per channel
      const r = pixels[i] >> 3;
      const g = pixels[i + 1] >> 3;
      const b = pixels[i + 2] >> 3;
      colorBuckets.add((r << 10) | (g << 5) | b);
    }
    const totalPixels = pixels.length / 4;
    const uniqueRatio = colorBuckets.size / totalPixels;
    // AI images have surprisingly few unique colors relative to pixel count
    return { isCompact: uniqueRatio < 0.08, uniqueRatio, uniqueColors: colorBuckets.size };
  }

  function analyzeEdgePattern(pixels, w, h) {
    // Sobel edge detection
    let edgeSum = 0;
    let edgeCount = 0;
    const edges = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const grayAt = (px, py) => {
          const i = (py * w + px) * 4;
          return 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        };
        const gx = -grayAt(x - 1, y - 1) + grayAt(x + 1, y - 1) - 2 * grayAt(x - 1, y) + 2 * grayAt(x + 1, y) - grayAt(x - 1, y + 1) + grayAt(x + 1, y + 1);
        const gy = -grayAt(x - 1, y - 1) - 2 * grayAt(x, y - 1) - grayAt(x + 1, y - 1) + grayAt(x - 1, y + 1) + 2 * grayAt(x, y + 1) + grayAt(x + 1, y + 1);
        const mag = Math.sqrt(gx * gx + gy * gy);
        edges.push(mag);
        edgeSum += mag;
        edgeCount++;
      }
    }
    const avgEdge = edgeSum / edgeCount;
    // Check for anomalously sharp local edges amid smooth regions
    let anomalyCount = 0;
    for (const e of edges) {
      if (e > avgEdge * 8) anomalyCount++;
    }
    const anomalyRatio = anomalyCount / edgeCount;
    return {
      tooSmooth: avgEdge < 8,
      sharpAnomalies: anomalyRatio > 0.002 && anomalyRatio < 0.02,
      avgEdge
    };
  }

  function analyzeFrequencyProxy(pixels, w, h) {
    // Detect block artifacts by measuring 8x8 cell boundary discontinuities
    let boundaryDiff = 0;
    let interiorDiff = 0;
    let boundaryCount = 0;
    let interiorCount = 0;
    const blockSize = 8;

    for (let y = 0; y < h - 1; y++) {
      for (let x = 0; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        const iRight = (y * w + (x + 1)) * 4;
        const iDown = ((y + 1) * w + x) * 4;
        const gCurr = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        const gRight = 0.299 * pixels[iRight] + 0.587 * pixels[iRight + 1] + 0.114 * pixels[iRight + 2];
        const gDown = 0.299 * pixels[iDown] + 0.587 * pixels[iDown + 1] + 0.114 * pixels[iDown + 2];
        const hDiff = Math.abs(gCurr - gRight);
        const vDiff = Math.abs(gCurr - gDown);
        const isBoundary = (x % blockSize === blockSize - 1) || (y % blockSize === blockSize - 1);
        if (isBoundary) {
          boundaryDiff += hDiff + vDiff;
          boundaryCount += 2;
        } else {
          interiorDiff += hDiff + vDiff;
          interiorCount += 2;
        }
      }
    }
    const avgBoundary = boundaryCount > 0 ? boundaryDiff / boundaryCount : 0;
    const avgInterior = interiorCount > 0 ? interiorDiff / interiorCount : 0;
    // Block artifacts: boundaries have disproportionately higher diff
    const ratio = avgInterior > 0 ? avgBoundary / avgInterior : 1;
    return { hasArtifacts: ratio > 1.4, ratio };
  }

  function analyzeSymmetry(pixels, w, h) {
    // Check horizontal symmetry (faces from face-synthesis models are often symmetric)
    let diff = 0;
    let count = 0;
    const midX = Math.floor(w / 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < midX; x++) {
        const lIdx = (y * w + x) * 4;
        const rIdx = (y * w + (w - 1 - x)) * 4;
        diff += Math.abs(pixels[lIdx] - pixels[rIdx]);
        diff += Math.abs(pixels[lIdx + 1] - pixels[rIdx + 1]);
        diff += Math.abs(pixels[lIdx + 2] - pixels[rIdx + 2]);
        count += 3;
      }
    }
    const symScore = 1 - (diff / count) / 255;
    return { highSymmetry: symScore > 0.88, score: symScore };
  }

  function analyzeTexture(pixels, w, h) {
    // Gray-Level Co-occurrence Matrix (simplified) — regular texture = AI
    const step = 4;
    let pairCount = 0;
    let entropySum = 0;
    const hist = new Array(256).fill(0);
    for (let y = 0; y < h - step; y += 2) {
      for (let x = 0; x < w - step; x += 2) {
        const i1 = (y * w + x) * 4;
        const i2 = ((y + step) * w + (x + step)) * 4;
        const g1 = Math.round(0.299 * pixels[i1] + 0.587 * pixels[i1 + 1] + 0.114 * pixels[i1 + 2]);
        const g2 = Math.round(0.299 * pixels[i2] + 0.587 * pixels[i2 + 1] + 0.114 * pixels[i2 + 2]);
        hist[Math.abs(g1 - g2)]++;
        pairCount++;
      }
    }
    // Entropy of difference histogram
    for (let i = 0; i < 256; i++) {
      const p = hist[i] / pairCount;
      if (p > 0) entropySum -= p * Math.log2(p);
    }
    // Low entropy = repetitive/regular texture = more likely AI
    return { tooRegular: entropySum < 3.5, entropy: entropySum };
  }

  // ── Text Analysis ───────────────────────────────────────────

  function analyzeText(text) {
    if (!text || text.trim().length < 80) {
      return { score: 0, signals: [], label: 'skip', confidence: 0 };
    }

    const result = { score: 0, signals: [], details: {} };
    const trimmed = text.trim();

    // Signal 1: Sentence length uniformity
    const sentences = trimmed.match(/[^.!?]+[.!?]+/g) || [];
    if (sentences.length >= 3) {
      const lengths = sentences.map(s => s.trim().length);
      const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
      const variance = lengths.reduce((a, b) => a + (b - mean) ** 2, 0) / lengths.length;
      const cv = Math.sqrt(variance) / mean; // Coefficient of variation
      if (cv < 0.25) {
        result.score += 20;
        result.signals.push('uniform_sentences');
        result.details.sentenceCV = cv.toFixed(3);
      }
    }

    // Signal 2: Filler phrases typical of AI output
    const aiPhrases = [
      'it is worth noting', 'it is important to note', 'it is essential to',
      'in conclusion', 'in summary', 'to summarize', 'overall,',
      'furthermore,', 'moreover,', 'additionally,', 'in addition,',
      'on the other hand', 'it goes without saying', 'needless to say',
      'as mentioned earlier', 'as previously stated', 'as we can see',
      'delve into', 'dive into', 'it\'s worth noting', 'it\'s important to note',
      'comprehensive', 'multifaceted', 'nuanced', 'pivotal',
      'at its core', 'in the realm of', 'when it comes to',
    ];
    const lc = trimmed.toLowerCase();
    const phraseHits = aiPhrases.filter(p => lc.includes(p));
    if (phraseHits.length >= 2) {
      result.score += Math.min(phraseHits.length * 8, 30);
      result.signals.push('ai_phrases');
      result.details.phrases = phraseHits.slice(0, 3);
    }

    // Signal 3: Lexical diversity (Type-Token Ratio)
    const words = trimmed.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
    if (words.length > 30) {
      const uniqueWords = new Set(words);
      const ttr = uniqueWords.size / words.length;
      if (ttr < 0.45) {
        result.score += 15;
        result.signals.push('low_lexical_diversity');
        result.details.ttr = ttr.toFixed(3);
      }
    }

    // Signal 4: Passive voice overuse
    const passivePatterns = /\b(is|are|was|were|be|been|being)\s+\w+ed\b/gi;
    const passiveMatches = (trimmed.match(passivePatterns) || []).length;
    const passiveRatio = sentences.length > 0 ? passiveMatches / sentences.length : 0;
    if (passiveRatio > 0.4) {
      result.score += 10;
      result.signals.push('passive_overuse');
    }

    // Signal 5: Punctuation regularity (AI uses commas very uniformly)
    const commaCount = (trimmed.match(/,/g) || []).length;
    const commaPerSentence = sentences.length > 0 ? commaCount / sentences.length : 0;
    if (commaPerSentence > 2.8 && sentences.length > 3) {
      result.score += 10;
      result.signals.push('heavy_punctuation');
    }

    // Signal 6: Burstiness — human text has bursty word reuse, AI does not
    const wordFreq = {};
    words.forEach(w => wordFreq[w] = (wordFreq[w] || 0) + 1);
    const freqs = Object.values(wordFreq).filter(f => f > 1);
    if (freqs.length > 0) {
      const avgFreq = freqs.reduce((a, b) => a + b, 0) / freqs.length;
      const freqVar = freqs.reduce((a, b) => a + (b - avgFreq) ** 2, 0) / freqs.length;
      const burstiness = Math.sqrt(freqVar) / (avgFreq + 0.001);
      if (burstiness < 0.6 && words.length > 50) {
        result.score += 15;
        result.signals.push('low_burstiness');
        result.details.burstiness = burstiness.toFixed(3);
      }
    }

    result.score = Math.min(result.score, 100);
    result.confidence = result.score;
    result.label = getLabel(result.score);
    return result;
  }

  // ── Helpers ─────────────────────────────────────────────────

  function getLabel(score) {
    if (score >= 70) return 'likely_ai';
    if (score >= 40) return 'possibly_ai';
    if (score >= 20) return 'uncertain';
    return 'likely_human';
  }

  function getLabelText(label) {
    switch (label) {
      case 'likely_ai': return 'Likely AI-generated';
      case 'possibly_ai': return 'Possibly AI-generated';
      case 'uncertain': return 'Uncertain';
      default: return 'Likely human';
    }
  }

  function getLabelColor(label) {
    switch (label) {
      case 'likely_ai': return 'danger';
      case 'possibly_ai': return 'warning';
      case 'uncertain': return 'info';
      default: return 'safe';
    }
  }

  return { analyzeImage, analyzeText, getLabel, getLabelText, getLabelColor };
})();

// Export for content script
if (typeof module !== 'undefined') module.exports = ShieldScanEngine;