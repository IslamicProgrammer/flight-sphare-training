import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { formatDateRu } from '@/lib/vacationRules';

interface VacationPdfInput {
  pilot_name: string;
  pilot_position: string;
  pilot_aircraft_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  is_main_part: boolean;
  pilot: { full_name: string; position: string; aircraft_type: string; base?: string };
}

const positionRu = (p: string) => p === 'CPT' ? 'Командир ВС (КВС)' : p === 'FO' ? 'Второй пилот' : p;

const buildHtml = (input: VacationPdfInput): string => {
  const today = formatDateRu(new Date().toISOString().slice(0, 10));
  const fullName = input.pilot.full_name;
  return `
  <div id="vac-pdf-root" style="
      width:794px;
      min-height:1123px;
      padding:0;
      margin:0;
      font-family: 'Helvetica', 'Arial', 'Segoe UI', sans-serif;
      color:#0b1a35;
      background:#ffffff;
      box-sizing:border-box;
      position:relative;
  ">
    <!-- Header bar -->
    <div style="background:linear-gradient(135deg,#0f2346 0%,#1d3a73 100%);color:#fff;padding:28px 48px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:24px;font-weight:800;letter-spacing:1px;">CENTRUM AIR</div>
        <div style="font-size:12px;opacity:0.85;margin-top:4px;">Авиакомпания · Лётный департамент</div>
      </div>
      <div style="text-align:right;font-size:11px;opacity:0.9;">
        <div>MF.HR-VAC-01</div>
        <div>${today}</div>
      </div>
    </div>

    <!-- Body -->
    <div style="padding:40px 64px 0 64px;">
      <!-- Recipient (top right) -->
      <div style="text-align:right;font-size:13px;line-height:1.6;margin-bottom:36px;">
        <div>Директору лётной службы</div>
        <div>АО «Centrum Air»</div>
        <div style="font-weight:bold;margin-top:4px;">______________________</div>
        <div style="font-size:10px;color:#666;">(Ф.И.О. руководителя)</div>
        <div style="margin-top:14px;">от ${positionRu(input.pilot_position)}</div>
        <div style="font-weight:bold;font-size:14px;">${fullName}</div>
        <div style="font-size:11px;color:#555;">Тип ВС: ${input.pilot_aircraft_type}${input.pilot.base ? ' · База: ' + input.pilot.base : ''}</div>
      </div>

      <!-- Title -->
      <div style="text-align:center;margin:30px 0 24px 0;">
        <div style="font-size:26px;font-weight:800;letter-spacing:3px;">ЗАЯВЛЕНИЕ</div>
        <div style="font-size:13px;color:#555;margin-top:6px;">о предоставлении ежегодного отпуска</div>
      </div>

      <!-- Body text -->
      <div style="font-size:15px;line-height:1.9;text-align:justify;text-indent:36px;margin-top:18px;">
        Я, <b>${fullName}</b>, прошу согласовать ${input.is_main_part ? '<b>основную часть</b> ' : ''}ежегодного оплачиваемого отпуска
        продолжительностью <b>${input.days_count}</b> календарных дней
        с <b>${formatDateRu(input.start_date)}</b> по <b>${formatDateRu(input.end_date)}</b>.
      </div>

      <!-- Details box -->
      <div style="margin-top:28px;background:#f4f7fc;border-left:4px solid #1d3a73;padding:16px 20px;border-radius:6px;font-size:13px;line-height:1.8;">
        <div><b>Должность:</b> ${positionRu(input.pilot_position)}</div>
        <div><b>Тип воздушного судна:</b> ${input.pilot_aircraft_type}</div>
        ${input.pilot.base ? `<div><b>База:</b> ${input.pilot.base}</div>` : ''}
        <div><b>Период:</b> ${formatDateRu(input.start_date)} — ${formatDateRu(input.end_date)} (${input.days_count} дн.)</div>
        <div><b>Тип отпуска:</b> ${input.is_main_part ? 'Основная часть (до 1 сентября)' : 'Дополнительная часть'}</div>
      </div>

      <!-- Signature block -->
      <div style="margin-top:90px;display:flex;justify-content:space-between;align-items:flex-end;font-size:13px;">
        <div>
          <div>Дата:</div>
          <div style="font-weight:bold;font-size:14px;margin-top:4px;">${today}</div>
        </div>
        <div style="text-align:right;">
          <div>Подпись: ____________________</div>
          <div style="font-size:11px;color:#666;margin-top:4px;">(${fullName})</div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div style="position:absolute;bottom:0;left:0;right:0;background:#0f2346;color:#fff;text-align:center;padding:10px;font-size:10px;">
      Centrum Air · Документ создан в системе Flight Sphere Training · ${today}
    </div>
  </div>
  `;
};

export const generateVacationPdf = async (input: VacationPdfInput) => {
  // Mount hidden container
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.zIndex = '-1';
  container.innerHTML = buildHtml(input);
  document.body.appendChild(container);

  try {
    const node = container.querySelector('#vac-pdf-root') as HTMLElement;
    const canvas = await html2canvas(node, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    });
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pageW = 210;
    const pageH = 297;
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    if (imgH <= pageH) {
      pdf.addImage(imgData, 'PNG', 0, 0, imgW, imgH);
    } else {
      // multi-page
      let remaining = imgH;
      let position = 0;
      while (remaining > 0) {
        pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
        remaining -= pageH;
        if (remaining > 0) {
          pdf.addPage();
          position -= pageH;
        }
      }
    }

    pdf.save(`Zayavlenie_otpusk_${input.pilot.full_name.replace(/\s+/g, '_')}_${input.start_date}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
};
