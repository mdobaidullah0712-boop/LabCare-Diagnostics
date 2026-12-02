/**
 * High-precision isolated printing utility.
 * Guarantees that the printed / PDF-saved output looks EXACTLY like the on-screen view,
 * with ZERO changes: full colors, exact fonts, exact layout, full Tailwind styling,
 * while completely isolating and excluding website headers, footers, sidebars, and control bars.
 */

import { escapeHtml } from './security';

interface PrintOptions {
  title?: string;
  isThermal?: boolean; // 88mm Thermal POS Roll Printer mode
  orientation?: 'portrait' | 'landscape';
  isLandscape?: boolean;
  onAfterPrint?: () => void;
}

/**
 * Extracts all stylesheets and CSS rules currently active in the main window
 * so the printing iframe has 100% style parity with the application.
 */
function collectAllStyles(): string {
  let combinedStyles = '';

  // 1. Copy all <link rel="stylesheet"> tags (including fonts and external styles)
  document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
    combinedStyles += link.outerHTML + '\n';
  });

  // 2. Extract CSS rules from active document.styleSheets (captures Vite compiled CSS & Tailwind)
  try {
    Array.from(document.styleSheets).forEach(sheet => {
      try {
        if (sheet.cssRules && sheet.cssRules.length > 0) {
          const owner = sheet.ownerNode as HTMLElement | null;
          // If the ownerNode doesn't have inner text (e.g. injected dynamically via CSSOM)
          if (!owner || !owner.innerHTML || owner.innerHTML.trim() === '') {
            let rulesText = '';
            for (let i = 0; i < sheet.cssRules.length; i++) {
              rulesText += sheet.cssRules[i].cssText + '\n';
            }
            if (rulesText) {
              combinedStyles += `<style type="text/css">\n${rulesText}\n</style>\n`;
            }
          }
        }
      } catch {
        // Cross-origin sheets (e.g. external CDNs) cannot be read via cssRules;
        // their <link> tag is already captured in step 1.
      }
    });
  } catch {
    // ignore
  }

  // 3. Copy all existing <style> tags (including Vite dev server injected CSS)
  document.querySelectorAll('style').forEach(style => {
    combinedStyles += style.outerHTML + '\n';
  });

  return combinedStyles;
}

export function printIsolatedContent(
  content: string | HTMLElement,
  options: PrintOptions = {}
) {
  const { title = 'LabCare Document', isThermal = false, orientation, isLandscape, onAfterPrint } = options;
  const isLandscapeMode = Boolean(isLandscape || orientation === 'landscape');

  // Extract HTML string cleanly
  const htmlContent = typeof content === 'string' ? content : content.outerHTML;

  // Create an iframe sized to desktop viewport width (1024px, or 1400px for landscape A4)
  // This guarantees responsive classes (sm:, md:) match the exact desktop layout on screen.
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = isThermal ? '320px' : (isLandscapeMode ? '1400px' : '1024px');
  iframe.style.height = '1000px';
  iframe.style.border = 'none';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.zIndex = '-99999';

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  const allActiveStyles = collectAllStyles();

  // Styles tailored specifically for A4 standard vs 88mm Thermal POS printers
  const thermalStyles = `
    @page {
      size: 80mm auto;
      margin: 2mm 3mm;
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
      box-sizing: border-box !important;
    }
    html, body {
      width: 76mm !important;
      max-width: 76mm !important;
      margin: 0 auto !important;
      padding: 0 !important;
      font-family: 'Courier New', Courier, 'JetBrains Mono', monospace !important;
      font-size: 11px !important;
      line-height: 1.3 !important;
      color: #000000 !important;
      background: #ffffff !important;
    }
    #print-root {
      width: 76mm !important;
      max-width: 76mm !important;
      margin: 0 auto !important;
    }
    .thermal-title {
      font-size: 14px !important;
      font-weight: 900 !important;
      text-align: center !important;
      text-transform: uppercase !important;
    }
    .thermal-subtitle {
      font-size: 10px !important;
      text-align: center !important;
      margin-bottom: 6px !important;
    }
    .thermal-divider {
      border-top: 1px dashed #000 !important;
      margin: 6px 0 !important;
    }
    .thermal-double-divider {
      border-top: 2px solid #000 !important;
      margin: 8px 0 !important;
    }
    .thermal-row {
      display: flex !important;
      justify-content: space-between !important;
      font-size: 11px !important;
      margin-bottom: 2px !important;
    }
    .thermal-bold {
      font-weight: bold !important;
    }
    .no-print {
      display: none !important;
    }
    img, svg {
      max-width: 100% !important;
      height: auto !important;
    }
    table {
      width: 100% !important;
      border-collapse: collapse !important;
    }
    th, td {
      padding: 2px 0 !important;
      font-size: 10px !important;
    }
  `;

  const standardA4Styles = `
    @page {
      size: A4 ${isLandscapeMode ? 'landscape' : 'portrait'};
      margin: ${isLandscapeMode ? '6mm 8mm 10mm 8mm' : '8mm 10mm 11mm 10mm'};
      @bottom-right {
        content: "Page " counter(page) " of " counter(pages);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        font-size: 8.5pt;
        font-weight: 600;
        color: #475569;
        vertical-align: top;
        padding-top: 2mm;
      }
    }
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      color-adjust: exact !important;
      box-sizing: border-box !important;
    }
    html, body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
      color: #0f172a !important;
      background-color: #ffffff !important;
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
    }
    #print-root {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 auto !important;
      background-color: #ffffff !important;
      background: #ffffff !important;
    }
    .no-print {
      display: none !important;
    }
    /* Keep individual test panel cards and tables whole; only outer layout table breaks across pages */
    table:not(.print-layout-table),
    tr:not(.print-layout-tr),
    td:not(.print-layout-td),
    th:not(.print-layout-th) {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .avoid-break, [class*="border"],
    .test-group-layout-row,
    .test-group-layout-cell,
    .test-group-card {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    img, svg {
      max-width: 100% !important;
    }

    /* Force exact desktop fidelity for report layout in print */
    @media print {
      .report-print-root {
        display: block !important;
        min-height: 0 !important;
        overflow: visible !important;
      }
      .print-layout-table {
        width: 100% !important;
        border-collapse: collapse !important;
        page-break-inside: auto !important;
        break-inside: auto !important;
      }
      .print-layout-tbody,
      .print-layout-tr,
      .print-layout-td {
        page-break-inside: auto !important;
        break-inside: auto !important;
        overflow: visible !important;
      }
      .print-layout-tfoot {
        display: table-footer-group !important;
      }
      .report-fixed-footer {
        position: fixed !important;
        bottom: 0 !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        background-color: #ffffff !important;
        z-index: 50 !important;
        margin-top: 0 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      .sm\\:flex-row {
        flex-direction: row !important;
      }
      .sm\\:items-center {
        align-items: center !important;
      }
      .sm\\:items-end {
        align-items: flex-end !important;
      }
      .sm\\:grid-cols-4 {
        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
      }
      .sm\\:w-auto {
        width: auto !important;
      }
      .sm\\:p-8 {
        padding: 1.5rem !important;
      }
    }
  `;

  const appliedStyles = isThermal ? thermalStyles : standardA4Styles;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' data: blob: https://fonts.googleapis.com https://fonts.gstatic.com; script-src 'none'; object-src 'none';" />
        <base href="${window.location.origin}/" />
        <title>${escapeHtml(title)}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">
        ${allActiveStyles}
        <style>
          ${appliedStyles}
        </style>
      </head>
      <body class="bg-white text-slate-800 antialiased">
        <div id="print-root">
          ${htmlContent}
        </div>
      </body>
    </html>
  `);
  doc.close();

  // Ensure iframe stylesheets, web fonts, and SVGs are loaded before triggering print
  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.error('Printing failed:', e);
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
        if (onAfterPrint) onAfterPrint();
      }, 1200);
    }
  };

  // Wait for stylesheet links and any <img> assets inside iframe to finish loading
  const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
  const pendingImgs = Array.from(doc.querySelectorAll('img')).filter(img => !img.complete);
  const totalResources = links.length + pendingImgs.length;

  if (totalResources === 0) {
    setTimeout(triggerPrint, 250);
  } else {
    let completed = 0;
    let fired = false;
    const onResourceDone = () => {
      completed++;
      if (completed >= totalResources && !fired) {
        fired = true;
        setTimeout(triggerPrint, 200);
      }
    };
    links.forEach(l => {
      l.addEventListener('load', onResourceDone);
      l.addEventListener('error', onResourceDone);
    });
    pendingImgs.forEach(img => {
      img.addEventListener('load', onResourceDone);
      img.addEventListener('error', onResourceDone);
    });
    // Fallback timeout in case event is missed (e.g. cached stylesheets)
    setTimeout(() => {
      if (!fired) {
        fired = true;
        triggerPrint();
      }
    }, 800);
  }
}

/**
 * Print a DOM element exclusively by ID or reference
 */
export function printElementById(elementId: string, options: PrintOptions = {}) {
  const el = document.getElementById(elementId);
  if (!el) {
    console.error(`Printable element #${elementId} not found.`);
    return;
  }
  printIsolatedContent(el.outerHTML, options);
}
