import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import companyLogo from '@/assets/company-logo.png';

const PAGE_WIDTH_PX = 794; // A4 @ ~96dpi

export type PdfExportOptions = {
  fileName: string;
  /** Top-left of the per-page header, e.g. "MF.FLT3-03-01" */
  docNumber?: string;
  /** Top-right of the per-page header, e.g. "ЗАДАНИЯ НА ТРЕНИРОВКУ ППЧЛЭ" */
  headerTitle?: string;
  /** Footer date in DD.MM.YYYY (defaults to today) */
  footerDate?: string;
};

/* ── Helpers ── */
const formatDateRu = (iso?: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}.${m}.${y}` : iso;
};

const loadLogo = (): Promise<string> =>
  new Promise(resolve => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d')!.drawImage(img, 0, 0);
          resolve(c.toDataURL('image/png'));
        } catch {
          resolve(companyLogo);
        }
      };
      img.onerror = () => resolve(companyLogo);
      img.src = companyLogo;
    } catch {
      resolve(companyLogo);
    }
  });

/**
 * Converts native form controls and Radix checkboxes inside the cloned element
 * into static, print-friendly representations.
 */
const prepareCloneForPrint = (source: HTMLElement, clone: HTMLElement) => {
  const srcInputs = source.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >('input, textarea, select');
  const cloneInputs = clone.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >('input, textarea, select');

  srcInputs.forEach((src, i) => {
    const dst = cloneInputs[i];
    if (!dst) return;

    if (src instanceof HTMLInputElement && (src.type === 'checkbox' || src.type === 'radio')) {
      const span = document.createElement('span');
      const checked = src.checked;
      span.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;min-width:14px;min-height:14px;border:1.5px solid #000000;border-radius:9999px;background:${checked ? '#000000' : '#ffffff'};vertical-align:middle;box-sizing:border-box;position:relative;line-height:14px;`;
      if (checked) {
        span.innerHTML =
          '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" style="display:block;flex:0 0 auto;"><path d="M2.3 6.2L4.8 8.7L9.7 3.3" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      }
      dst.parentElement?.replaceChild(span, dst);
      return;
    }

    if (src instanceof HTMLSelectElement) {
      const span = document.createElement('span');
      span.textContent = src.value || '';
      span.style.cssText =
        'display:inline-block;font:inherit;color:#000;padding:0 4px;text-align:center;width:100%;';
      dst.parentElement?.replaceChild(span, dst);
      return;
    }

    if (src instanceof HTMLTextAreaElement) {
      const div = document.createElement('div');
      div.textContent = src.value || '';
      div.style.cssText =
        'white-space:pre-wrap;font:inherit;color:#000;padding:6px 8px;min-height:60px;border:1px solid #000;background:#fff;';
      dst.parentElement?.replaceChild(div, dst);
      return;
    }

    const span = document.createElement('span');
    let val = src.value || '';
    if (src.type === 'date' && val) {
      const [y, m, d] = val.split('-');
      if (y && m && d) val = `${d}.${m}.${y}`;
    }
    span.textContent = val;
    span.style.cssText =
      'display:inline-block;font:inherit;color:#000;padding:0 2px;min-height:14px;width:100%;';
    dst.parentElement?.replaceChild(span, dst);
  });

  clone.querySelectorAll<HTMLElement>('[role="checkbox"]').forEach(el => {
    const checked =
      el.getAttribute('aria-checked') === 'true' || el.getAttribute('data-state') === 'checked';
    el.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;min-width:14px;min-height:14px;border:1.5px solid #000000;border-radius:9999px;background:${checked ? '#000000' : '#ffffff'};vertical-align:middle;box-sizing:border-box;position:relative;padding:0;line-height:14px;`;
    el.innerHTML = checked
      ? '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" style="display:block;flex:0 0 auto;"><path d="M2.3 6.2L4.8 8.7L9.7 3.3" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '';
  });

  clone.querySelectorAll<HTMLElement>('[data-signature-box="true"]').forEach(el => {
    el.style.border = '0';
    el.style.background = 'transparent';
  });

  clone.querySelectorAll<HTMLElement>('button').forEach(b => {
    b.style.display = 'none';
  });
  clone.querySelectorAll<HTMLElement>('.print\\:hidden').forEach(el => {
    el.style.display = 'none';
  });
  clone.querySelectorAll<HTMLElement>('[data-pdf-hide="true"]').forEach(el => {
    el.style.display = 'none';
  });
  clone.querySelectorAll<HTMLElement>('[data-pdf-only="true"]').forEach(el => {
    el.classList.remove('hidden');
    el.style.display = 'block';
    el.style.width = '100%';
  });

  // Keep manual page-break markers as zero-height elements for PDF pagination.
  clone.querySelectorAll<HTMLElement>('[data-page-break="true"]').forEach(el => {
    el.style.display = 'block';
    el.style.height = '0';
    el.style.margin = '0';
    el.style.padding = '0';
    el.style.overflow = 'hidden';
  });
};

/**
 * Returns the list of "sections" to paginate. If the root contains explicit
 * [data-pdf-section] elements, those are used. Otherwise we fall back to the
 * direct children of the root container (the form itself).
 */
const collectSections = (root: HTMLElement): HTMLElement[] => {
  const explicit = Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-section]'));
  if (explicit.length > 0) return explicit;
  return Array.from(root.children).filter(
    (n): n is HTMLElement => n instanceof HTMLElement && n.offsetHeight > 0,
  );
};

/**
 * Renders the source element as a multi-page A4 PDF using section-based
 * pagination: each top-level child is captured separately and placed on the
 * current page if it fits, otherwise on a new page. Sections taller than one
 * page are sliced.
 */
export async function exportElementToPdf(
  source: HTMLElement,
  options: PdfExportOptions,
): Promise<void> {
  const docNumber = options.docNumber || 'MF.FLT3-03-01';
  const headerTitle = options.headerTitle || '';
  const footerDate =
    options.footerDate || formatDateRu(new Date().toISOString().slice(0, 10));

  let host: HTMLDivElement | null = null;
  try {
    const clone = source.cloneNode(true) as HTMLElement;
    clone.style.width = `${PAGE_WIDTH_PX}px`;
    clone.style.maxWidth = `${PAGE_WIDTH_PX}px`;
    clone.style.margin = '0';
    clone.style.padding = '0';
    clone.style.boxShadow = 'none';
    clone.style.boxSizing = 'border-box';
    clone.style.background = '#ffffff';
    clone.style.color = '#000000';

    prepareCloneForPrint(source, clone);

    const cloneHeader = clone.querySelector<HTMLElement>('[data-doc-header="true"]');
    if (cloneHeader) cloneHeader.style.display = 'none';

    host = document.createElement('div');
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;background:#ffffff;z-index:-1;`;
    host.appendChild(clone);
    document.body.appendChild(host);

    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    const sections = collectSections(clone);

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfW = pdf.internal.pageSize.getWidth(); // 210
    const pdfH = pdf.internal.pageSize.getHeight(); // 297

    const SIDE_MARGIN_MM = 8;
    const TOP_MARGIN_MM = 4;
    const BOTTOM_MARGIN_MM = 4;
    const SECTION_GAP_MM = 2;
    const contentW = pdfW - SIDE_MARGIN_MM * 2;

    const logoDataUrl = await loadLogo();

    // Build header/footer canvases (full PDF width; we draw flush left/right)
    const headerHtmlW = Math.round((pdfW / 25.4) * 96); // mm -> px @ 96dpi
    const buildHeaderHtml = () => `
      <div style="width:${headerHtmlW}px;background:#fff;font-family:'Segoe UI',Arial,sans-serif;box-sizing:border-box;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 16px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.04em;color:#000;white-space:nowrap;flex:0 0 auto;min-width:140px;">${docNumber}</div>
          <div style="flex:1;display:flex;align-items:center;justify-content:center;">
            <img src="${logoDataUrl}" alt="logo" style="height:40px;object-fit:contain;display:block;" />
          </div>
          <div style="font-size:11px;font-weight:700;letter-spacing:0.03em;color:#000;text-align:right;flex:0 0 auto;min-width:140px;max-width:240px;">${headerTitle}</div>
        </div>
        <div style="height:3px;background:#dc2626;margin:0 8px;"></div>
      </div>`;

    const buildFooterHtml = (pageNo: number, total: number) => `
      <div style="width:${headerHtmlW}px;background:#fff;font-family:'Segoe UI',Arial,sans-serif;padding:6px 24px;box-sizing:border-box;border-top:1px solid #000;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#000;">
        <span>${footerDate}</span>
        <span>Страница ${pageNo} из ${total}</span>
      </div>`;

    const renderHtmlToCanvas = async (html: string) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${headerHtmlW}px;background:#fff;`;
      wrap.innerHTML = html;
      document.body.appendChild(wrap);
      await new Promise(requestAnimationFrame);
      const c = await html2canvas(wrap.firstElementChild as HTMLElement, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        width: headerHtmlW,
        windowWidth: headerHtmlW,
      });
      document.body.removeChild(wrap);
      return c;
    };

    const headerCanvas = await renderHtmlToCanvas(buildHeaderHtml());
    const headerMmH = (headerCanvas.height / headerCanvas.width) * pdfW;

    // Pre-render a sample footer to know its height (page count uses same height)
    const sampleFooterCanvas = await renderHtmlToCanvas(buildFooterHtml(1, 1));
    const footerMmH = (sampleFooterCanvas.height / sampleFooterCanvas.width) * pdfW;

    const usableTop = headerMmH + TOP_MARGIN_MM;
    const usableBottom = pdfH - footerMmH - BOTTOM_MARGIN_MM;
    const usableH = usableBottom - usableTop;

    // Capture every section to a canvas first (so we know heights for pagination)
    type SectionImg = { dataUrl: string; widthMm: number; heightMm: number };
    const sectionImgs: SectionImg[] = [];
    for (const sec of sections) {
      const c = await html2canvas(sec, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: PAGE_WIDTH_PX,
      });
      const widthMm = contentW;
      const heightMm = (c.height / c.width) * widthMm;
      sectionImgs.push({ dataUrl: c.toDataURL('image/png'), widthMm, heightMm });
    }

    // Plan pages: pack sections greedily; slice oversized sections.
    type Placement = { dataUrl: string; x: number; y: number; w: number; h: number };
    const pages: Placement[][] = [[]];
    let cursorY = usableTop;

    const newPage = () => {
      pages.push([]);
      cursorY = usableTop;
    };

    for (const img of sectionImgs) {
      // If the section fits on the current page → place it
      const remaining = usableBottom - cursorY;
      if (img.heightMm <= remaining) {
        pages[pages.length - 1].push({
          dataUrl: img.dataUrl,
          x: SIDE_MARGIN_MM,
          y: cursorY,
          w: img.widthMm,
          h: img.heightMm,
        });
        cursorY += img.heightMm + SECTION_GAP_MM;
        continue;
      }

      // Doesn't fit. If page already has content, start a new page.
      if (pages[pages.length - 1].length > 0) newPage();

      // If the section fits on a fresh page → place it whole
      if (img.heightMm <= usableH) {
        pages[pages.length - 1].push({
          dataUrl: img.dataUrl,
          x: SIDE_MARGIN_MM,
          y: cursorY,
          w: img.widthMm,
          h: img.heightMm,
        });
        cursorY += img.heightMm + SECTION_GAP_MM;
        continue;
      }

      // Section is taller than a single page → slice it across pages.
      // We slice by mapping mm back to source canvas pixel rows.
      // Re-decode the dataURL into an image to slice via canvas.
      // eslint-disable-next-line @typescript-eslint/no-loop-func
      await new Promise<void>(resolve => {
        const im = new Image();
        im.onload = () => {
          const pxPerMm = im.width / img.widthMm;
          let consumedMm = 0;
          while (consumedMm < img.heightMm - 0.1) {
            const sliceMm = Math.min(usableH, img.heightMm - consumedMm);
            const slicePx = Math.round(sliceMm * pxPerMm);
            const startPx = Math.round(consumedMm * pxPerMm);
            const sc = document.createElement('canvas');
            sc.width = im.width;
            sc.height = slicePx;
            const ctx = sc.getContext('2d')!;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sc.width, sc.height);
            ctx.drawImage(im, 0, startPx, im.width, slicePx, 0, 0, im.width, slicePx);
            pages[pages.length - 1].push({
              dataUrl: sc.toDataURL('image/png'),
              x: SIDE_MARGIN_MM,
              y: usableTop,
              w: img.widthMm,
              h: sliceMm,
            });
            consumedMm += sliceMm;
            if (consumedMm < img.heightMm - 0.1) newPage();
          }
          // After slicing, advance cursor past the last slice on the current page
          cursorY = usableTop + (img.heightMm - Math.floor(img.heightMm / usableH) * usableH);
          if (cursorY < usableTop) cursorY = usableTop;
          cursorY += SECTION_GAP_MM;
          resolve();
        };
        im.src = img.dataUrl;
      });
    }

    const totalPages = pages.length;

    // Render
    for (let p = 0; p < totalPages; p++) {
      if (p > 0) pdf.addPage();
      pdf.addImage(headerCanvas.toDataURL('image/png'), 'PNG', 0, 0, pdfW, headerMmH);
      for (const pl of pages[p]) {
        pdf.addImage(pl.dataUrl, 'PNG', pl.x, pl.y, pl.w, pl.h);
      }
      const footerCanvas = await renderHtmlToCanvas(buildFooterHtml(p + 1, totalPages));
      pdf.addImage(footerCanvas.toDataURL('image/png'), 'PNG', 0, pdfH - footerMmH, pdfW, footerMmH);
    }

    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = options.fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    try {
      window.open(url, '_blank', 'noopener');
    } catch {
      /* no-op */
    }
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  } finally {
    if (host && host.parentNode) host.parentNode.removeChild(host);
  }
}

/* ─────────────────────────────────────────────────────────────────────────────
 * exportLongFormToPdf
 *
 * Отдельная логика для длинных форм Pilot/Instructor Competence.
 * Не добавляет внешний header. Пагинация идёт по логическим секциям формы,
 * поэтому таблицы не режутся произвольно между страницами.
 * ──────────────────────────────────────────────────────────────────────────── */
export async function exportLongFormToPdf(
  source: HTMLElement,
  options: PdfExportOptions,
): Promise<void> {
  const footerDate =
    options.footerDate || formatDateRu(new Date().toISOString().slice(0, 10));

  let host: HTMLDivElement | null = null;
  try {
    const clone = source.cloneNode(true) as HTMLElement;
    clone.style.width = `${PAGE_WIDTH_PX}px`;
    clone.style.maxWidth = `${PAGE_WIDTH_PX}px`;
    clone.style.margin = '0';
    clone.style.padding = source.style.padding || '32px';
    clone.style.boxShadow = 'none';
    clone.style.boxSizing = 'border-box';
    clone.style.background = '#ffffff';
    clone.style.color = '#000000';

    prepareCloneForPrint(source, clone);

    host = document.createElement('div');
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;background:#ffffff;z-index:-1;`;
    host.appendChild(clone);
    document.body.appendChild(host);

    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = pdf.internal.pageSize.getHeight();

    const SIDE_MARGIN_MM = 8;
    const TOP_MARGIN_MM = 8;
    const BOTTOM_MARGIN_MM = 4;
    const SECTION_GAP_MM = 2;
    const contentW = pdfW - SIDE_MARGIN_MM * 2;

    const headerHtmlW = Math.round((pdfW / 25.4) * 96);
    const buildFooterHtml = (pageNo: number, total: number) => `
      <div style="width:${headerHtmlW}px;background:#fff;font-family:'Segoe UI',Arial,sans-serif;padding:6px 24px;box-sizing:border-box;border-top:1px solid #000;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#000;">
        <span>${footerDate}</span>
        <span>Страница ${pageNo} из ${total}</span>
      </div>`;

    const renderHtmlToCanvas = async (html: string) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${headerHtmlW}px;background:#fff;`;
      wrap.innerHTML = html;
      document.body.appendChild(wrap);
      await new Promise(requestAnimationFrame);
      const c = await html2canvas(wrap.firstElementChild as HTMLElement, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        width: headerHtmlW,
        windowWidth: headerHtmlW,
      });
      document.body.removeChild(wrap);
      return c;
    };

    const sampleFooterCanvas = await renderHtmlToCanvas(buildFooterHtml(1, 1));
    const footerMmH = (sampleFooterCanvas.height / sampleFooterCanvas.width) * pdfW;
    const usableTop = TOP_MARGIN_MM;
    const usableBottom = pdfH - footerMmH - BOTTOM_MARGIN_MM;
    const usableH = usableBottom - usableTop;

    const markedItems = Array.from(
      clone.querySelectorAll<HTMLElement>('[data-pdf-section], [data-page-break="true"]'),
    );
    const items = markedItems.length > 0
      ? markedItems
      : Array.from(clone.children).filter(
          (n): n is HTMLElement => n instanceof HTMLElement && n.offsetHeight > 0,
        );

    const rootRect = clone.getBoundingClientRect();
    type Placement = { dataUrl: string; x: number; y: number; w: number; h: number };
    const pages: Placement[][] = [[]];
    let cursorY = usableTop;

    const newPage = () => {
      if (pages[pages.length - 1].length === 0) return;
      pages.push([]);
      cursorY = usableTop;
    };

    const placeImage = async (dataUrl: string, widthMm: number, heightMm: number, xMm: number) => {
      const remaining = usableBottom - cursorY;
      if (heightMm <= remaining) {
        pages[pages.length - 1].push({ dataUrl, x: xMm, y: cursorY, w: widthMm, h: heightMm });
        cursorY += heightMm + SECTION_GAP_MM;
        return;
      }

      newPage();
      if (heightMm <= usableH) {
        pages[pages.length - 1].push({ dataUrl, x: xMm, y: cursorY, w: widthMm, h: heightMm });
        cursorY += heightMm + SECTION_GAP_MM;
        return;
      }

      await new Promise<void>(resolve => {
        const im = new Image();
        im.onload = () => {
          const pxPerMm = im.width / widthMm;
          let consumedMm = 0;
          while (consumedMm < heightMm - 0.1) {
            const sliceMm = Math.min(usableH, heightMm - consumedMm);
            const slicePx = Math.round(sliceMm * pxPerMm);
            const startPx = Math.round(consumedMm * pxPerMm);
            const sc = document.createElement('canvas');
            sc.width = im.width;
            sc.height = slicePx;
            const ctx = sc.getContext('2d')!;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sc.width, sc.height);
            ctx.drawImage(im, 0, startPx, im.width, slicePx, 0, 0, im.width, slicePx);
            pages[pages.length - 1].push({
              dataUrl: sc.toDataURL('image/png'),
              x: xMm,
              y: cursorY,
              w: widthMm,
              h: sliceMm,
            });
            consumedMm += sliceMm;
            if (consumedMm < heightMm - 0.1) {
              pages.push([]);
              cursorY = usableTop;
            } else {
              cursorY += sliceMm + SECTION_GAP_MM;
            }
          }
          resolve();
        };
        im.src = dataUrl;
      });
    };

    for (const item of items) {
      if (item.getAttribute('data-page-break') === 'true') {
        newPage();
        continue;
      }
      const rect = item.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const c = await html2canvas(item, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: Math.ceil(rect.width),
        windowWidth: PAGE_WIDTH_PX,
      });
      const widthMm = (rect.width / PAGE_WIDTH_PX) * contentW;
      const heightMm = (c.height / c.width) * widthMm;
      const xMm = SIDE_MARGIN_MM + ((rect.left - rootRect.left) / PAGE_WIDTH_PX) * contentW;
      await placeImage(c.toDataURL('image/png'), widthMm, heightMm, xMm);
    }

    const totalPages = Math.max(1, pages.length);
    for (let p = 0; p < totalPages; p++) {
      if (p > 0) pdf.addPage();
      for (const pl of pages[p]) {
        pdf.addImage(pl.dataUrl, 'PNG', pl.x, pl.y, pl.w, pl.h);
      }
      const footerCanvas = await renderHtmlToCanvas(buildFooterHtml(p + 1, totalPages));
      pdf.addImage(footerCanvas.toDataURL('image/png'), 'PNG', 0, pdfH - footerMmH, pdfW, footerMmH);
    }

    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = options.fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    try {
      window.open(url, '_blank', 'noopener');
    } catch {
      /* no-op */
    }
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  } finally {
    if (host && host.parentNode) host.parentNode.removeChild(host);
  }
}
