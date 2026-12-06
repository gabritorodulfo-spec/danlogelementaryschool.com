import type { PrincipalDocument, UploadedCourseDocument } from '../types/schoolConfig';

const DOM_PRINT_STYLE_ID = 'danlog-dom-print-style';
const DOM_PRINT_ROOT_ID = 'danlog-dom-print-root';
const PRINT_MODAL_ID = 'danlog-print-preview-modal';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFileName(name: string, ext = 'html'): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  const base = cleaned || 'danlog_document';
  return base.toLowerCase().endsWith(`.${ext}`) ? base : `${base}.${ext}`;
}

function removeExistingPrintNodes(): void {
  document.getElementById(DOM_PRINT_STYLE_ID)?.remove();
  document.getElementById(DOM_PRINT_ROOT_ID)?.remove();
  document.getElementById(PRINT_MODAL_ID)?.remove();
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function buildStandalonePrintableHtml(rawHtml: string, docTitle: string): string {
  const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
  const styles = Array.from(parsed.querySelectorAll('style'))
    .map((el) => el.textContent ?? '')
    .join('\n');
  const bodyHtml = parsed.body?.innerHTML ?? rawHtml;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(docTitle)}</title>
    <style>
      ${styles}
      .danlog-standalone-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        background: #F1F5F9;
        border-bottom: 1px solid #CBD5E1;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 13px;
        margin-bottom: 20px;
      }
      .danlog-standalone-btn {
        background: #15803D;
        color: #ffffff;
        border: 0;
        border-radius: 6px;
        padding: 8px 14px;
        font-weight: 700;
        cursor: pointer;
      }
      @media print {
        .danlog-standalone-bar { display: none !important; }
      }
    </style>
  </head>
  <body>
    <div class="danlog-standalone-bar">
      <span><strong>${escapeHtml(docTitle)}</strong> — Ready to Print</span>
      <button class="danlog-standalone-btn" onclick="window.print()">Print Document</button>
    </div>
    ${bodyHtml}
    <script>
      window.addEventListener('load', function () {
        setTimeout(function () { window.print(); }, 250);
      });
    </script>
  </body>
</html>`;
}

function mountDomPrintRoot(html: string): {
  styleText: string;
  bodyHtml: string;
  titleText: string;
} {
  removeExistingPrintNodes();

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const styleText = Array.from(parsed.querySelectorAll('style'))
    .map((el) => el.textContent ?? '')
    .join('\n');
  const bodyHtml = parsed.body?.innerHTML ?? html;
  const titleText = parsed.title?.trim() || 'Danlog Elementary School Document';

  const style = document.createElement('style');
  style.id = DOM_PRINT_STYLE_ID;
  style.textContent = `
    #${DOM_PRINT_ROOT_ID} { display: none; }
    @media print {
      body > *:not(#${DOM_PRINT_ROOT_ID}) { display: none !important; }
      #${DOM_PRINT_ROOT_ID} {
        display: block !important;
        position: static !important;
        width: 100% !important;
        background: #ffffff !important;
        color: #111315 !important;
      }
      ${styleText}
    }
  `;

  const container = document.createElement('div');
  container.id = DOM_PRINT_ROOT_ID;
  container.innerHTML = bodyHtml;

  document.head.appendChild(style);
  document.body.appendChild(container);

  return { styleText, bodyHtml, titleText };
}

function openHtmlPrintPreviewModal(
  rawHtml: string,
  titleText: string,
  styleText: string,
  bodyHtml: string,
  onAfterClose?: () => void
): void {
  document.getElementById(PRINT_MODAL_ID)?.remove();

  const overlay = document.createElement('div');
  overlay.id = PRINT_MODAL_ID;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `Print preview: ${titleText}`);
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:rgba(11,20,38,0.68);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Arial,Helvetica,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'background:#ffffff;width:100%;max-width:880px;max-height:92vh;border-radius:14px;border:1px solid #E2E5E9;box-shadow:0 24px 60px rgba(0,0,0,0.28);display:flex;flex-direction:column;overflow:hidden;';

  const header = document.createElement('div');
  header.style.cssText =
    'padding:14px 20px;border-bottom:1px solid #E2E5E9;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:#F8FAFC;';

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'min-width:200px;';
  const titleEl = document.createElement('div');
  titleEl.textContent = titleText;
  titleEl.style.cssText = 'font-size:15px;font-weight:700;color:#111315;';
  const hintEl = document.createElement('div');
  hintEl.textContent =
    'Click Print Document (or press Ctrl+P / Cmd+P), or download the standalone printable copy.';
  hintEl.style.cssText = 'font-size:12px;color:#475569;margin-top:2px;';
  titleWrap.appendChild(titleEl);
  titleWrap.appendChild(hintEl);

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;';

  const printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.textContent = 'Print Document';
  printBtn.style.cssText =
    'background:#15803D;color:#ffffff;border:0;border-radius:8px;padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;';

  const downloadBtn = document.createElement('button');
  downloadBtn.type = 'button';
  downloadBtn.textContent = 'Download Printable Copy (.html)';
  downloadBtn.style.cssText =
    'background:#ffffff;color:#111315;border:1px solid #CBD5E1;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText =
    'background:#ffffff;color:#475569;border:1px solid #CBD5E1;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;';

  const statusNote = document.createElement('div');
  statusNote.style.cssText =
    'display:none;padding:9px 20px;background:#FEF3C7;border-bottom:1px solid #F59E0B;color:#92400E;font-size:12px;';

  const previewScroll = document.createElement('div');
  previewScroll.style.cssText =
    'flex:1;overflow:auto;padding:24px;background:#E2E8F0;';

  const sheetFrame = document.createElement('iframe');
  sheetFrame.title = `Printable sheet preview: ${titleText}`;
  sheetFrame.style.cssText =
    'width:100%;min-height:560px;height:66vh;background:#ffffff;border:1px solid #CBD5E1;border-radius:8px;box-shadow:0 4px 18px rgba(15,23,42,0.08);';

  const cleanupAll = () => {
    window.removeEventListener('keydown', onKeyDown);
    removeExistingPrintNodes();
    onAfterClose?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      cleanupAll();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  closeBtn.onclick = cleanupAll;
  overlay.onclick = (e) => {
    if (e.target === overlay) {
      cleanupAll();
    }
  };

  downloadBtn.onclick = () => {
    const standalone = buildStandalonePrintableHtml(rawHtml, titleText);
    const blob = new Blob([standalone], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, sanitizeFileName(titleText, 'html'));
  };

  printBtn.onclick = () => {
    let triggered = false;
    const onBefore = () => {
      triggered = true;
    };
    window.addEventListener('beforeprint', onBefore, { once: true });

    // Try printing the preview iframe first, then current window
    let frameAttempted = false;
    try {
      const fWin = sheetFrame.contentWindow;
      if (fWin) {
        frameAttempted = true;
        fWin.addEventListener(
          'beforeprint',
          () => {
            triggered = true;
          },
          { once: true }
        );
        const tFrame = performance.now();
        fWin.focus();
        fWin.print();
        if (performance.now() - tFrame > 120) {
          triggered = true;
        }
      }
    } catch {
      frameAttempted = false;
    }

    if (!triggered) {
      const t0 = performance.now();
      try {
        window.focus();
        window.print();
      } catch {
        // Handled below
      }
      if (performance.now() - t0 > 120) {
        triggered = true;
      }
    }

    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBefore);
      if (!triggered && !frameAttempted) {
        statusNote.textContent =
          'Your embedded preview frame blocked the popup print dialog. Press Ctrl+P (or Cmd+P), or click "Download Printable Copy (.html)" to open and print in your browser.';
        statusNote.style.display = 'block';
      } else if (!triggered) {
        statusNote.textContent =
          'If the system print dialog did not appear in this embedded frame, press Ctrl+P (or Cmd+P) or click "Download Printable Copy (.html)" to print directly.';
        statusNote.style.display = 'block';
      }
    }, 180);
  };

  actions.appendChild(printBtn);
  actions.appendChild(downloadBtn);
  actions.appendChild(closeBtn);
  header.appendChild(titleWrap);
  header.appendChild(actions);

  previewScroll.appendChild(sheetFrame);
  card.appendChild(header);
  card.appendChild(statusNote);
  card.appendChild(previewScroll);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const previewHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(titleText)}</title>
    <style>${styleText}</style>
  </head>
  <body>${bodyHtml}</body>
</html>`;
  sheetFrame.srcdoc = previewHtml;
}

function openPdfAttachmentPrintModal(
  objectUrl: string,
  fileName: string,
  fallbackPrint?: () => void
): void {
  removeExistingPrintNodes();

  const overlay = document.createElement('div');
  overlay.id = PRINT_MODAL_ID;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `Print attached file: ${fileName}`);
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:rgba(11,20,38,0.68);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Arial,Helvetica,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'background:#ffffff;width:100%;max-width:920px;max-height:92vh;border-radius:14px;border:1px solid #E2E5E9;box-shadow:0 24px 60px rgba(0,0,0,0.28);display:flex;flex-direction:column;overflow:hidden;';

  const header = document.createElement('div');
  header.style.cssText =
    'padding:14px 20px;border-bottom:1px solid #E2E5E9;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:#F8FAFC;';

  const titleWrap = document.createElement('div');
  const titleEl = document.createElement('div');
  titleEl.textContent = `Print Attached PDF — ${fileName}`;
  titleEl.style.cssText = 'font-size:15px;font-weight:700;color:#111315;';
  const subEl = document.createElement('div');
  subEl.textContent =
    'Use the PDF viewer printer icon below, print the official document sheet, or download the PDF to print.';
  subEl.style.cssText = 'font-size:12px;color:#475569;margin-top:2px;';
  titleWrap.appendChild(titleEl);
  titleWrap.appendChild(subEl);

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;';

  const cleanupAll = () => {
    window.removeEventListener('keydown', onKeyDown);
    overlay.remove();
    URL.revokeObjectURL(objectUrl);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      cleanupAll();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const pdfFrame = document.createElement('iframe');
  pdfFrame.title = `Attached PDF: ${fileName}`;
  pdfFrame.src = objectUrl;
  pdfFrame.style.cssText =
    'width:100%;height:68vh;min-height:480px;border:0;background:#F1F5F9;';

  const printPdfBtn = document.createElement('button');
  printPdfBtn.type = 'button';
  printPdfBtn.textContent = 'Print Attached PDF';
  printPdfBtn.style.cssText =
    'background:#15803D;color:#ffffff;border:0;border-radius:8px;padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;';

  const statusNote = document.createElement('div');
  statusNote.style.cssText =
    'display:none;padding:9px 20px;background:#FEF3C7;border-bottom:1px solid #F59E0B;color:#92400E;font-size:12px;';

  printPdfBtn.onclick = () => {
    let triggered = false;
    try {
      const fWin = pdfFrame.contentWindow;
      if (fWin) {
        const t0 = performance.now();
        fWin.focus();
        fWin.print();
        if (performance.now() - t0 > 120) {
          triggered = true;
        }
      }
    } catch {
      triggered = false;
    }

    window.setTimeout(() => {
      if (!triggered) {
        statusNote.textContent =
          'Your browser PDF viewer handles direct PDF printing via the printer icon at the top-right of the PDF preview below, or you can click "Download PDF" or "Print Official Sheet".';
        statusNote.style.display = 'block';
      }
    }, 180);
  };

  actions.appendChild(printPdfBtn);

  if (fallbackPrint) {
    const sheetBtn = document.createElement('button');
    sheetBtn.type = 'button';
    sheetBtn.textContent = 'Print Official Sheet';
    sheetBtn.style.cssText =
      'background:#0F3D2E;color:#ffffff;border:0;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;';
    sheetBtn.onclick = () => {
      cleanupAll();
      fallbackPrint();
    };
    actions.appendChild(sheetBtn);
  }

  const downloadLink = document.createElement('a');
  downloadLink.href = objectUrl;
  downloadLink.download = fileName || 'document.pdf';
  downloadLink.textContent = 'Download PDF';
  downloadLink.style.cssText =
    'background:#ffffff;color:#111315;border:1px solid #CBD5E1;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;text-decoration:none;';
  actions.appendChild(downloadLink);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText =
    'background:#ffffff;color:#475569;border:1px solid #CBD5E1;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;cursor:pointer;';
  closeBtn.onclick = cleanupAll;
  actions.appendChild(closeBtn);

  overlay.onclick = (e) => {
    if (e.target === overlay) {
      cleanupAll();
    }
  };

  header.appendChild(titleWrap);
  header.appendChild(actions);
  card.appendChild(header);
  card.appendChild(statusNote);
  card.appendChild(pdfFrame);
  overlay.appendChild(card);
  document.body.appendChild(overlay);
}

function waitForImages(container: HTMLElement, timeoutMs = 1500): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img')).filter((img) => !img.complete);
  if (imgs.length === 0) return Promise.resolve();

  const imgPromises = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      })
  );

  return Promise.race([
    Promise.all(imgPromises).then(() => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}

function executeWindowPrintWithFallback(
  rawHtml: string,
  titleText: string,
  styleText: string,
  bodyHtml: string,
  onCleanup?: () => void
): void {
  let beforePrintFired = false;
  let cleaned = false;

  const cleanupDomOnly = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', onAfterPrint);
    document.getElementById(DOM_PRINT_STYLE_ID)?.remove();
    document.getElementById(DOM_PRINT_ROOT_ID)?.remove();
    onCleanup?.();
  };

  const onBeforePrint = () => {
    beforePrintFired = true;
  };

  const onAfterPrint = () => {
    cleanupDomOnly();
  };

  window.addEventListener('beforeprint', onBeforePrint, { once: true });
  window.addEventListener('afterprint', onAfterPrint, { once: true });

  const startMs = performance.now();
  try {
    window.focus();
    window.print();
  } catch {
    // Fallback modal handled below
  }
  const elapsedMs = performance.now() - startMs;

  if (beforePrintFired || elapsedMs > 120) {
    window.setTimeout(cleanupDomOnly, 60000);
    return;
  }

  // Some browsers fire beforeprint asynchronously right after window.print() returns
  window.setTimeout(() => {
    if (beforePrintFired) {
      window.setTimeout(cleanupDomOnly, 60000);
      return;
    }
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', onAfterPrint);
    // Keep DOM print root mounted so Ctrl+P / Cmd+P or Retry Print inside modal works cleanly!
    openHtmlPrintPreviewModal(rawHtml, titleText, styleText, bodyHtml, onCleanup);
  }, 140);
}

export function printHtmlViaIframe(html: string, onCleanup?: () => void): void {
  const { styleText, bodyHtml, titleText } = mountDomPrintRoot(html);
  const root = document.getElementById(DOM_PRINT_ROOT_ID);
  const pendingImages = root
    ? Array.from(root.querySelectorAll('img')).some((img) => !img.complete)
    : false;

  if (!pendingImages || !root) {
    // Call window.print() synchronously inside the user click gesture!
    executeWindowPrintWithFallback(html, titleText, styleText, bodyHtml, onCleanup);
    return;
  }

  void waitForImages(root).then(() => {
    executeWindowPrintWithFallback(html, titleText, styleText, bodyHtml, onCleanup);
  });
}

export async function printAttachedFileUrl(
  fileUrl: string,
  fallbackPrint?: () => void,
  fileName?: string
): Promise<void> {
  try {
    const res = await fetch(fileUrl, { credentials: 'same-origin' });
    if (!res.ok) {
      if (fallbackPrint) {
        fallbackPrint();
      }
      return;
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const resolvedName = fileName || 'school_document';

    if (
      contentType.startsWith('text/') ||
      contentType.includes('csv') ||
      contentType.includes('json') ||
      contentType.includes('xml')
    ) {
      const text = await res.text();
      const textHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(resolvedName)}</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #111315; margin: 32px; line-height: 1.5; }
      h2 { font-size: 15px; margin: 0 0 12px 0; border-bottom: 1px solid #DCE0E6; padding-bottom: 8px; }
      pre { white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.55; background: #ffffff; border: 1px solid #DCE0E6; padding: 16px; border-radius: 6px; }
      @media print { body { margin: 16px; } pre { border: 0; padding: 0; } }
    </style>
  </head>
  <body>
    <h2>${escapeHtml(resolvedName)}</h2>
    <pre>${escapeHtml(text)}</pre>
  </body>
</html>`;
      printHtmlViaIframe(textHtml);
      return;
    }

    const blob = await res.blob();
    const blobType = (blob.type || contentType).toLowerCase();

    if (blobType.startsWith('image/')) {
      const objectUrl = URL.createObjectURL(blob);
      const imageHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(resolvedName)}</title>
    <style>
      body { margin: 20px; display: flex; justify-content: center; align-items: flex-start; background: #ffffff; }
      img { max-width: 100%; max-height: 95vh; object-fit: contain; }
      @media print { body { margin: 0; } img { max-height: 100%; } }
    </style>
  </head>
  <body>
    <img src="${objectUrl}" alt="${escapeHtml(resolvedName)}" />
  </body>
</html>`;
      printHtmlViaIframe(imageHtml, () => URL.revokeObjectURL(objectUrl));
      return;
    }

    if (blobType.includes('pdf') || fileUrl.toLowerCase().includes('.pdf')) {
      const objectUrl = URL.createObjectURL(blob);
      openPdfAttachmentPrintModal(objectUrl, resolvedName, fallbackPrint);
      return;
    }

    if (fallbackPrint) {
      fallbackPrint();
    }
  } catch {
    if (fallbackPrint) {
      fallbackPrint();
    }
  }
}

export interface PrintTeacherDocumentOptions {
  doc: UploadedCourseDocument;
  schoolName: string;
  campusAddress: string;
  authorName: string;
  principalDisplayName: string;
  principalRoleTitle: string;
  ao2DisplayName: string;
  ao2Username: string;
  ao2Token?: string;
  authQueryParam?: string;
  isEndorsed: boolean;
}

export function printTeacherDocument({
  doc,
  schoolName,
  campusAddress,
  authorName,
  principalDisplayName,
  principalRoleTitle,
  ao2DisplayName,
  ao2Username,
  ao2Token,
  authQueryParam,
  isEndorsed,
}: PrintTeacherDocumentOptions): void {
  const ext = doc.fileName.toLowerCase().split('.').pop();
  const isImage = ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp';
  const queryAuth =
    authQueryParam || (ao2Token ? `ao2Token=${encodeURIComponent(ao2Token)}` : '');
  const fileUrl = `/api/documents/${encodeURIComponent(doc.id)}/file?${queryAuth}`;
  const statusLabel = isEndorsed
    ? 'Endorsed/Principal'
    : doc.principalReviewStatus || 'Submitted Document';

  const printableHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(doc.title)} — ${escapeHtml(schoolName)}</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #111315; margin: 36px; line-height: 1.5; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #15803D; padding-bottom: 14px; margin-bottom: 20px; }
      .school { font-size: 16px; font-weight: 700; margin: 0 0 4px 0; }
      .sub { font-size: 11px; color: #525866; margin: 0; }
      .stamp { border: 2px solid ${isEndorsed ? '#047857' : '#334155'}; color: ${isEndorsed ? '#047857' : '#334155'}; font-size: 11px; font-weight: 700; padding: 6px 10px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
      h1 { font-size: 20px; margin: 0 0 8px 0; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; background: #F8F9FA; border: 1px solid #DCE0E6; padding: 12px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 18px; }
      .remark { background: #ECFDF5; border: 1px solid #A7F3D0; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 18px; }
      .content-box { border: 1px solid #DCE0E6; padding: 16px; border-radius: 8px; white-space: pre-wrap; font-size: 12.5px; line-height: 1.6; }
      .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 38px; font-size: 12px; }
      .sig-line { border-top: 1px solid #111315; padding-top: 6px; }
      @media print { body { margin: 20px; } }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <p class="school">${escapeHtml(schoolName)}</p>
        <p class="sub">${escapeHtml(campusAddress)} · Est. 1975</p>
      </div>
      <div class="stamp">${escapeHtml(statusLabel)}</div>
    </div>
    <h1>${escapeHtml(doc.title)}</h1>
    <div class="meta">
      <div><strong>Submitted By:</strong> ${escapeHtml(authorName)}</div>
      <div><strong>Category:</strong> ${escapeHtml(doc.category)}</div>
      <div><strong>Grade / Section:</strong> ${escapeHtml(doc.targetCourse)}</div>
      <div><strong>Uploaded File:</strong> ${escapeHtml(doc.fileName)} (${escapeHtml(doc.fileSizeLabel)})</div>
      <div><strong>Submitted:</strong> ${escapeHtml(doc.uploadedAt)}</div>
      <div><strong>${isEndorsed ? 'Endorsed At' : 'Review Status'}:</strong> ${escapeHtml(
        isEndorsed ? doc.endorsedAt ?? 'Upon Principal Approval' : doc.principalReviewStatus
      )}</div>
    </div>
    ${
      doc.principalNote
        ? `<div class="remark"><strong>Principal Remark:</strong> ${escapeHtml(doc.principalNote)}</div>`
        : ''
    }
    <div class="content-box">${
      doc.documentContent
        ? escapeHtml(doc.documentContent)
        : escapeHtml(doc.notes || 'Attached school document verified for school records.')
    }</div>
    ${
      isImage && queryAuth
        ? `<div style="margin-top:16px;text-align:center;"><img src="${fileUrl}" style="max-width:100%;max-height:420px;border:1px solid #DCE0E6;" /></div>`
        : ''
    }
    <div class="sig-grid">
      <div>
        <div class="sig-line"><strong>${escapeHtml(
          isEndorsed ? doc.endorsedBy ?? principalDisplayName : authorName
        )}</strong><br/>${escapeHtml(
          isEndorsed
            ? `${principalRoleTitle} · Endorsed/Principal`
            : `Submitting Faculty · ${doc.targetCourse}`
        )}</div>
      </div>
      <div>
        <div class="sig-line"><strong>${escapeHtml(ao2DisplayName)}</strong><br/>Printed by @${escapeHtml(ao2Username)}</div>
      </div>
    </div>
  </body>
</html>`;

  printHtmlViaIframe(printableHtml);
}

export interface PrintPrincipalDocumentOptions {
  doc: PrincipalDocument;
  schoolName: string;
  campusAddress: string;
  ao2DisplayName: string;
  ao2Username: string;
  authQueryParam: string;
}

export function printPrincipalDocument({
  doc,
  schoolName,
  campusAddress,
  ao2DisplayName,
  ao2Username,
  authQueryParam,
}: PrintPrincipalDocumentOptions): void {
  const ext = doc.fileName.toLowerCase().split('.').pop();
  const isImage = ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp';
  const fileUrl = `/api/principal-documents/${encodeURIComponent(doc.id)}/file?${authQueryParam}`;

  const printableHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(doc.title)} — ${escapeHtml(schoolName)}</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #111315; margin: 36px; line-height: 1.5; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1E3A8A; padding-bottom: 14px; margin-bottom: 20px; }
      .school { font-size: 16px; font-weight: 700; margin: 0 0 4px 0; }
      .sub { font-size: 11px; color: #525866; margin: 0; }
      .stamp { border: 2px solid #1E3A8A; color: #1E3A8A; font-size: 11px; font-weight: 700; padding: 6px 10px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
      h1 { font-size: 20px; margin: 0 0 8px 0; }
      .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; background: #F8F9FA; border: 1px solid #DCE0E6; padding: 12px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 18px; }
      .notes { background: #EFF6FF; border: 1px solid #BFDBFE; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 18px; }
      .content-box { border: 1px solid #DCE0E6; padding: 16px; border-radius: 8px; white-space: pre-wrap; font-size: 12.5px; line-height: 1.6; }
      .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 38px; font-size: 12px; }
      .sig-line { border-top: 1px solid #111315; padding-top: 6px; }
      @media print { body { margin: 20px; } }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <p class="school">${escapeHtml(schoolName)}</p>
        <p class="sub">${escapeHtml(campusAddress)} · Office of the School Principal</p>
      </div>
      <div class="stamp">${escapeHtml(doc.category)}</div>
    </div>
    <h1>${escapeHtml(doc.title)}</h1>
    <div class="meta">
      <div><strong>Issued By:</strong> ${escapeHtml(doc.uploadedByName)} (@${escapeHtml(doc.uploadedByUsername)})</div>
      <div><strong>Category:</strong> ${escapeHtml(doc.category)}</div>
      <div><strong>Target Audience:</strong> ${escapeHtml(doc.targetAudience)}</div>
      <div><strong>Issued At:</strong> ${escapeHtml(doc.uploadedAt)}</div>
      <div><strong>Attached File:</strong> ${escapeHtml(doc.fileName)} (${escapeHtml(doc.fileSizeLabel)})</div>
      <div><strong>Notified Accounts:</strong> ${doc.notifiedAccountCount} portal accounts</div>
    </div>
    ${
      doc.notes
        ? `<div class="notes"><strong>Principal Summary Notes:</strong> ${escapeHtml(doc.notes)}</div>`
        : ''
    }
    <div class="content-box">${
      doc.documentContent
        ? escapeHtml(doc.documentContent)
        : escapeHtml(doc.notes || 'Official issuance from the Office of the School Principal.')
    }</div>
    ${
      isImage && authQueryParam
        ? `<div style="margin-top:16px;text-align:center;"><img src="${fileUrl}" style="max-width:100%;max-height:420px;border:1px solid #DCE0E6;" /></div>`
        : ''
    }
    <div class="sig-grid">
      <div>
        <div class="sig-line"><strong>${escapeHtml(doc.uploadedByName)}</strong><br/>School Principal · Issuing Authority</div>
      </div>
      <div>
        <div class="sig-line"><strong>${escapeHtml(ao2DisplayName)}</strong><br/>Printed by @${escapeHtml(ao2Username)}</div>
      </div>
    </div>
  </body>
</html>`;

  printHtmlViaIframe(printableHtml);
}
