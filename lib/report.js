// ============================================================
// ShieldScan — PDF Report Generator
// Generates a printable HTML report that can be saved as PDF
// ============================================================

const ReportGenerator = (() => {

  function generateHTML(reportData) {
    const {
      url, title, timestamp, lang,
      imagesScanned, textsScanned, linksScanned,
      flaggedImages, flaggedTexts, flaggedLinks,
      imageResults, textResults, linkResults,
      version
    } = reportData;

    const date = new Date(timestamp).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      dateStyle: 'full', timeStyle: 'short'
    });

    const totalThreats = flaggedImages + flaggedTexts + flaggedLinks;
    const riskLevel = totalThreats === 0 ? 'Low' : totalThreats <= 3 ? 'Medium' : 'High';
    const riskColor = { Low: '#16a34a', Medium: '#d97706', High: '#dc2626' }[riskLevel];

    const signalMap = {
      uniform_noise: 'Uniform noise pattern',
      compact_palette: 'Compact color palette',
      smooth_edges: 'Smooth/unnatural edges',
      edge_anomalies: 'Edge anomalies',
      frequency_artifacts: 'Frequency domain artifacts',
      high_symmetry: 'High bilateral symmetry',
      regular_texture: 'Regular/repetitive texture',
      uniform_sentences: 'Uniform sentence lengths',
      ai_phrases: 'AI filler phrases detected',
      low_lexical_diversity: 'Low lexical diversity',
      passive_overuse: 'Excessive passive voice',
      low_burstiness: 'Low text burstiness',
      ip_hostname: 'IP address as hostname',
      deep_subdomain: 'Deep subdomain nesting',
      homoglyph_domain: 'Homoglyph/lookalike domain',
      brand_in_subdomain: 'Brand name in subdomain',
      long_url: 'Abnormally long URL',
      suspicious_path: 'Suspicious path keywords',
      heavy_encoding: 'Heavy URL encoding',
      no_https: 'No HTTPS encryption',
      suspicious_tld: 'Suspicious TLD',
      many_dashes: 'Many dashes in domain',
      at_symbol: '@ symbol in URL',
    };

    const severityBadge = (score) => {
      if (score >= 70) return `<span style="background:#fee2e2;color:#dc2626;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">HIGH · ${score}%</span>`;
      if (score >= 40) return `<span style="background:#fef3c7;color:#d97706;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">MED · ${score}%</span>`;
      return `<span style="background:#dbeafe;color:#2563eb;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">LOW · ${score}%</span>`;
    };

    const renderImageRows = () => (imageResults || []).map((r, i) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:8px 12px;font-size:12px;color:#64748b;">#${i + 1}</td>
        <td style="padding:8px 12px;font-size:12px;">${r.src ? `<span style="font-family:monospace;font-size:10px;color:#475569;max-width:180px;display:inline-block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.src}">${r.src}</span>` : 'Unknown source'}</td>
        <td style="padding:8px 12px;">${severityBadge(r.score)}</td>
        <td style="padding:8px 12px;font-size:11px;color:#64748b;">${(r.signals || []).map(s => signalMap[s] || s).join(', ')}</td>
      </tr>
    `).join('');

    const renderTextRows = () => (textResults || []).map((r, i) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:8px 12px;font-size:12px;color:#64748b;">#${i + 1}</td>
        <td style="padding:8px 12px;font-size:12px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${(r.excerpt || '').replace(/"/g, '&quot;')}">${r.excerpt || '(no excerpt)'}</td>
        <td style="padding:8px 12px;">${severityBadge(r.score)}</td>
        <td style="padding:8px 12px;font-size:11px;color:#64748b;">${(r.signals || []).map(s => signalMap[s] || s).join(', ')}</td>
      </tr>
    `).join('');

    const renderLinkRows = () => (linkResults || []).map((r, i) => `
      <tr style="border-bottom:1px solid #f1f5f9;">
        <td style="padding:8px 12px;font-size:12px;color:#64748b;">#${i + 1}</td>
        <td style="padding:8px 12px;font-size:11px;font-family:monospace;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.url}">${r.url}</td>
        <td style="padding:8px 12px;">${severityBadge(r.score)}</td>
        <td style="padding:8px 12px;font-size:11px;color:#64748b;">${(r.signals || []).map(s => signalMap[s] || s).join(', ')}</td>
      </tr>
    `).join('');

    return `<!DOCTYPE html>
<html lang="${lang || 'en'}">
<head>
<meta charset="UTF-8">
<title>ShieldScan Report — ${(title || '').replace(/</g, '&lt;')}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color:#1e293b; background:#fff; font-size:13px; }
  @media print {
    .no-print { display:none !important; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page-break { page-break-before: always; }
  }
  .btn-print { background:#4f46e5; color:#fff; border:none; padding:10px 20px; border-radius:7px; font-size:13px; font-weight:600; cursor:pointer; margin:16px; }
  .btn-print:hover { background:#4338ca; }
</style>
</head>
<body>

<div class="no-print" style="background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:12px;padding:0 8px;">
  <button class="btn-print" onclick="window.print()">Print / Save as PDF</button>
  <span style="font-size:12px;color:#64748b;">Use your browser's Print dialog → Save as PDF</span>
</div>

<!-- Header -->
<div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:32px 40px;">
  <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px;">
    <div style="width:44px;height:44px;background:rgba(255,255,255,0.2);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:22px;">🛡</div>
    <div>
      <div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;">ShieldScan</div>
      <div style="font-size:12px;opacity:0.8;letter-spacing:0.05em;text-transform:uppercase;">AI Content Detection Report v${version || '2.0'}</div>
    </div>
    <div style="margin-left:auto;text-align:right;">
      <div style="font-size:11px;opacity:0.7;">Generated</div>
      <div style="font-size:13px;font-weight:600;">${date}</div>
    </div>
  </div>

  <div style="background:rgba(255,255,255,0.12);border-radius:10px;padding:16px 20px;">
    <div style="font-size:11px;opacity:0.7;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.05em;">Scanned page</div>
    <div style="font-size:15px;font-weight:600;margin-bottom:4px;">${(title || 'Untitled Page').replace(/</g, '&lt;')}</div>
    <div style="font-size:11px;opacity:0.7;font-family:monospace;word-break:break-all;">${(url || '').replace(/</g, '&lt;')}</div>
  </div>
</div>

<!-- Risk summary -->
<div style="padding:28px 40px;border-bottom:1px solid #f1f5f9;">
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:16px;margin-bottom:20px;">
    <div style="background:#fef2f2;border:1px solid #fee2e2;border-radius:10px;padding:16px 20px;">
      <div style="font-size:11px;color:#ef4444;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:6px;">AI Images</div>
      <div style="font-size:32px;font-weight:800;color:#dc2626;line-height:1;">${flaggedImages || 0}</div>
      <div style="font-size:11px;color:#ef4444;margin-top:4px;">of ${imagesScanned || 0} scanned</div>
    </div>
    <div style="background:#fffbeb;border:1px solid #fef3c7;border-radius:10px;padding:16px 20px;">
      <div style="font-size:11px;color:#f59e0b;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:6px;">AI Text Blocks</div>
      <div style="font-size:32px;font-weight:800;color:#d97706;line-height:1;">${flaggedTexts || 0}</div>
      <div style="font-size:11px;color:#f59e0b;margin-top:4px;">of ${textsScanned || 0} scanned</div>
    </div>
    <div style="background:#fef2f2;border:1px solid #fee2e2;border-radius:10px;padding:16px 20px;">
      <div style="font-size:11px;color:#ef4444;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:6px;">Phishing Links</div>
      <div style="font-size:32px;font-weight:800;color:#dc2626;line-height:1;">${flaggedLinks || 0}</div>
      <div style="font-size:11px;color:#ef4444;margin-top:4px;">of ${linksScanned || 0} checked</div>
    </div>
    <div style="background:#f0fdf4;border:1px solid #dcfce7;border-radius:10px;padding:16px 20px;">
      <div style="font-size:11px;color:#16a34a;text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:6px;">Risk Level</div>
      <div style="font-size:28px;font-weight:800;color:${riskColor};line-height:1;">${riskLevel}</div>
      <div style="font-size:11px;color:#16a34a;margin-top:4px;">${totalThreats} threat${totalThreats !== 1 ? 's' : ''} detected</div>
    </div>
  </div>
</div>

<!-- Flagged images -->
${(imageResults || []).length > 0 ? `
<div style="padding:24px 40px;border-bottom:1px solid #f1f5f9;">
  <h2 style="font-size:15px;font-weight:700;color:#1e293b;margin-bottom:16px;display:flex;align-items:center;gap:8px;">
    <span style="background:#fee2e2;color:#dc2626;width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;">🖼</span>
    Flagged Images (${imageResults.length})
  </h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;border-radius:8px;overflow:hidden;">
    <thead>
      <tr style="background:#f8fafc;">
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">#</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Source</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Score</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Signals</th>
      </tr>
    </thead>
    <tbody>${renderImageRows()}</tbody>
  </table>
</div>` : ''}

<!-- Flagged text -->
${(textResults || []).length > 0 ? `
<div style="padding:24px 40px;border-bottom:1px solid #f1f5f9;" class="page-break">
  <h2 style="font-size:15px;font-weight:700;color:#1e293b;margin-bottom:16px;display:flex;align-items:center;gap:8px;">
    <span style="background:#fef3c7;color:#d97706;width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;">📝</span>
    Flagged Text Blocks (${textResults.length})
  </h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;border-radius:8px;overflow:hidden;">
    <thead>
      <tr style="background:#f8fafc;">
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">#</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Excerpt</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Score</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Signals</th>
      </tr>
    </thead>
    <tbody>${renderTextRows()}</tbody>
  </table>
</div>` : ''}

<!-- Phishing links -->
${(linkResults || []).length > 0 ? `
<div style="padding:24px 40px;border-bottom:1px solid #f1f5f9;">
  <h2 style="font-size:15px;font-weight:700;color:#1e293b;margin-bottom:16px;display:flex;align-items:center;gap:8px;">
    <span style="background:#fee2e2;color:#dc2626;width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;">🔒</span>
    Suspicious Links (${linkResults.length})
  </h2>
  <table style="width:100%;border-collapse:collapse;border:1px solid #f1f5f9;border-radius:8px;overflow:hidden;">
    <thead>
      <tr style="background:#f8fafc;">
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">#</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">URL</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Score</th>
        <th style="padding:8px 12px;text-align:left;font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">Signals</th>
      </tr>
    </thead>
    <tbody>${renderLinkRows()}</tbody>
  </table>
</div>` : ''}

<!-- Footer -->
<div style="padding:20px 40px;background:#f8fafc;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;">
  <div style="font-size:11px;color:#94a3b8;">
    ShieldScan v${version || '2.0'} · Heuristic analysis · Results are probabilistic, not definitive.
  </div>
  <div style="font-size:11px;color:#94a3b8;">
    Built for Mind Installers Hackathon 4.0 · IIMT College of Engineering, Greater Noida
  </div>
</div>

</body>
</html>`;
  }

  function openReport(reportData) {
    const html = generateHTML(reportData);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return { generateHTML, openReport };
})();

if (typeof module !== 'undefined') module.exports = ReportGenerator;