import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { users } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import SignaturePad from '@/components/SignaturePad';
import { ArrowLeft, Download, Save } from 'lucide-react';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import confetti from 'canvas-confetti';
import CompanyHeader from '@/components/CompanyHeader';
import companyLogo from '@/assets/company-logo.png';
import SimpleExamForm from '@/components/exam/SimpleExamForm';
import { usePilotsRoster, type RosterPerson } from '@/hooks/usePilotsRoster';

/* ── Cyrillic → Latin transliteration (GOST 7.79 / ICAO style) ── */
const TRANSLIT_MAP: Record<string, string> = {
  а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',
  к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',
  х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'iu',я:'ia',
};
const translitWord = (w: string): string => {
  let out = '';
  for (const ch of w) {
    const lower = ch.toLowerCase();
    const mapped = TRANSLIT_MAP[lower];
    if (mapped === undefined) { out += ch; continue; }
    if (ch === lower) out += mapped;
    else out += mapped.charAt(0).toUpperCase() + mapped.slice(1);
  }
  return out;
};
/** Transliterates full Russian name and drops patronymic (keeps first 2 words).
 *  "Петров Алексей Сергеевич" → "Petrov Aleksei" */
const transliterateName = (full: string): string => {
  const parts = full.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map(translitWord).join(' ');
};

/* ───── section items ─────
   Item types:
   - 'graded'  → numbered row with Repeat / Attempt 1 / Attempt 2 inputs
   - 'note'    → informational row spanning all 4 columns (no inputs)
*/
type SectionItem =
  | { kind: 'graded'; code: string; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'subnote'; code: string; text: string };

type PreambleField =
  | { kind: 'check'; key: string; label: string }
  | { kind: 'input'; key: string; label: string; suffix?: string; width?: number }
  | { kind: 'inputPair'; key1: string; key2: string; label: string; suffix1?: string; suffix2?: string }
  | { kind: 'text'; text: string };

type SectionPreamble = {
  leftTitle?: string;
  left?: PreambleField[];
  right?: PreambleField[];
  belowText?: string;
};

const SECTIONS: { id: number; title: string; items: SectionItem[]; preamble?: SectionPreamble }[] = [
  {
    id: 1, title: 'SECTION 1 – Flight Preparation',
    items: [
      { kind: 'graded', code: '1.4', text: 'Use of checklist prior to starting engines, starting procedures, radio and navigational equipment check, selection and setting of navigation and communication frequencies' },
      { kind: 'graded', code: '1.6', text: 'Before take-off checks' },
    ],
  },
  {
    id: 2, title: 'SECTION 2 – Take-offs',
    items: [
      { kind: 'subnote', code: '2.5', text: 'Take off with simulated engine failure:' },
      { kind: 'graded', code: '2.5.2', text: 'Between V1 and V2' },
      { kind: 'graded', code: '2.6', text: 'Rejected take off at a reasonable speed before reaching V1' },
    ],
  },
  {
    id: 3, title: 'SECTION 3 – Flight Maneuvers and Procedures',
    items: [
      { kind: 'subnote', code: '3.4', text: 'Normal and abnormal operations of the following systems. A mandatory minimum of 3 abnormal items shall be selected from 3.4.0 to 3.4.14 inclusive.' },
      { kind: 'graded', code: '3.4.0', text: 'Engine' },
      { kind: 'graded', code: '3.4.1', text: 'Pressurization and air conditioning' },
      { kind: 'graded', code: '3.4.2', text: 'Pitot / static system' },
      { kind: 'graded', code: '3.4.3', text: 'Fuel system' },
      { kind: 'graded', code: '3.4.4', text: 'Electrical system' },
      { kind: 'graded', code: '3.4.5', text: 'Hydraulic system  G+B G+Y' },
      { kind: 'graded', code: '3.4.6', text: 'Flight Control and Trim system' },
      { kind: 'graded', code: '3.4.7', text: 'Anti- and de-icing system. Glare shield heating' },
      { kind: 'graded', code: '3.4.8', text: 'Autopilot / Flight Director' },
      { kind: 'graded', code: '3.4.9', text: 'Stall warning/avoidance devices, and stability augmentation devices' },
      { kind: 'graded', code: '3.4.10', text: 'Ground proximity warning system, Weather radar, radio altimeter, transponder' },
      { kind: 'graded', code: '3.4.11', text: 'Radios, navigation equipment, instruments, flight management system' },
      { kind: 'graded', code: '3.4.12', text: 'Landing gear and brake' },
      { kind: 'graded', code: '3.4.13', text: 'Slat and flap system' },
      { kind: 'graded', code: '3.4.14', text: 'Auxiliary power unit' },
      { kind: 'subnote', code: '3.6', text: 'Abnormal and emergency procedures. A mandatory minimum of 3 abnormal items shall be selected from 3.6.1 to 3.6.9 inclusive.' },
      { kind: 'graded', code: '3.6.1', text: 'Fire drills, including evacuation' },
      { kind: 'graded', code: '3.6.2', text: 'Smoke control and removal' },
      { kind: 'graded', code: '3.6.3', text: 'Engine failures, shutdown and restart at a safe height' },
      { kind: 'graded', code: '3.6.5', text: 'Wind shear at take-off / landing' },
      { kind: 'graded', code: '3.6.6', text: 'Simulated cabin pressure failure / Emergency descent' },
      { kind: 'graded', code: '3.6.7', text: 'Incapacitation of flight crew member' },
      { kind: 'graded', code: '3.6.8', text: 'Other emergency procedures as outlines in the appropriate AFM' },
      { kind: 'graded', code: '3.6.9', text: 'TCAS Event' },
      { kind: 'subnote', code: '3.8', text: 'Instrument flight procedures' },
      { kind: 'graded', code: '3.8.1', text: 'Adherence to departure and arrival routes, and ATC instructions' },
      { kind: 'graded', code: '3.8.3', text: '3D operations to a decision height (DH) of 200 ft or higher if required by the approach procedure:' },
      { kind: 'graded', code: '3.8.3.1', text: 'Manually, without flight director' },
      { kind: 'graded', code: '3.8.3.4', text: 'Manually with one engine simulated' },
      { kind: 'note', text: 'inoperative during final approach, either until touchdown or through the complete missed approach procedure (as applicable), starting:\n(i) before passing 1 000 ft above aerodrome level; and\n(ii) after passing 1 000 ft above aerodrome level.' },
      { kind: 'graded', code: '3.8.4', text: '2D operations down to MDH/A' },
    ],
  },
  {
    id: 4, title: 'SECTION 4 – Missed Approach Procedures',
    items: [
      { kind: 'graded', code: '4.4', text: 'Manually go-around with critical engine simulated inoperative after an instrument approach on reaching DH/ MDH/A or MAP' },
    ],
  },
  {
    id: 5, title: 'SECTION 5 – Landings',
    items: [
      { kind: 'graded', code: '5.5', text: 'Landing with critical engine simulated inoperative.' },
    ],
  },
  {
    id: 6, title: 'SECTION 6 – Landings',
    preamble: {
      leftTitle: 'Low Visibility Operations',
      left: [
        { kind: 'check', key: 's6_initialQual', label: 'Initial Qualification' },
        { kind: 'check', key: 's6_revalidation', label: 'Revalidation' },
      ],
      right: [
        { kind: 'inputPair', key1: 's6_approachMinimaFt', key2: 's6_approachMinimaM', label: 'Approach minima:', suffix1: 'ft. /', suffix2: 'm' },
        { kind: 'input', key: 's6_takeoffRVR', label: 'Take off RVR:', suffix: 'm' },
      ],
    },
    items: [
      { kind: 'graded', code: '6.1', text: 'Rejected take-off at minimum authorized RVR' },
      { kind: 'graded', code: '6.2', text: 'CAT II/III approaches' },
      { kind: 'note', text: 'In simulated instrument flight conditions down to the applicable DH, using flight guidance system.' },
      { kind: 'graded', code: '6.3', text: 'Go-around after approaches as indicated in 6.2 on reaching DH' },
      { kind: 'note', text: 'The training shall also include a go-around due to (simulated) insufficient RVR, wind shear, aeroplane deviation in excess of approach limits for a successful approach, and ground/airborne equipment failure prior to reaching DH and go around with simulated airborne equipment failure.' },
      { kind: 'graded', code: '6.4', text: 'Landing(s)' },
      { kind: 'note', text: 'With visual reference established at DH following an instrument approach. Depending on the specific flight guidance system, an automatic landing shall be performed.' },
    ],
  },
  {
    id: 7, title: 'SECTION 7 – Right Hand Seat',
    preamble: {
      left: [
        { kind: 'check', key: 's7_initialQual', label: 'Initial Qualification' },
        { kind: 'check', key: 's7_revalidation', label: 'Revalidation' },
      ],
      belowText: 'When operating in the RHS, the checks required for operating in the LHS must, in addition, be valid and current.',
    },
    items: [
      { kind: 'graded', code: '7.1', text: 'Engine failure after V1' },
      { kind: 'graded', code: '7.2', text: 'Engine out G/A' },
      { kind: 'graded', code: '7.3', text: 'Engine out approach and landing' },
    ],
  },
  {
    id: 8, title: 'SECTION 8 – Non technical skills',
    items: [
      { kind: 'graded', code: '8.1', text: 'Leadership & Teamwork' },
      { kind: 'graded', code: '8.2', text: 'Communication' },
      { kind: 'graded', code: '8.3', text: 'Situational Awareness' },
      { kind: 'graded', code: '8.4', text: 'Workload Management' },
      { kind: 'graded', code: '8.5', text: 'Decision Making' },
    ],
  },
];

const SECTIONS_V2: typeof SECTIONS = [
  {
    id: 1, title: 'SECTION 1 – Flight Preparation',
    items: [
      { kind: 'graded', code: '1.1', text: 'Performance calculation' },
      { kind: 'graded', code: '1.2', text: 'Cockpit preparation' },
      { kind: 'graded', code: '1.3', text: 'Use of checklist' },
      { kind: 'graded', code: '1.4', text: 'Starting and taxi procedures' },
      { kind: 'graded', code: '1.5', text: 'Before take-off checks' },
    ],
  },
  {
    id: 2, title: 'SECTION 2 – Take-offs',
    items: [
      { kind: 'graded', code: '2.1', text: 'Normal take-off' },
      { kind: 'graded', code: '2.3', text: 'Cross wind take-off' },
      { kind: 'graded', code: '2.5.1', text: 'One ENG inoperative after V2' },
      { kind: 'graded', code: '2.5.2', text: 'One ENG inoperative between V1 and V2' },
      { kind: 'graded', code: '2.6', text: 'RTO before V1' },
    ],
  },
  {
    id: 3, title: 'SECTION 3 – Flight Maneuvers and Procedures',
    items: [
      { kind: 'subnote', code: '3.4', text: 'Normal and abnormal operations of the following systems. A mandatory minimum of 3 abnormal items shall be selected from 3.4.0 to 3.4.14 inclusive.' },
      { kind: 'graded', code: '3.4.0', text: 'Engine' },
      { kind: 'graded', code: '3.4.1', text: 'Pressurization/ Air-conditioning/ Pneumatic' },
      { kind: 'graded', code: '3.4.2', text: 'Pitot / static' },
      { kind: 'graded', code: '3.4.3', text: 'Fuel' },
      { kind: 'graded', code: '3.4.4', text: 'Electrical' },
      { kind: 'graded', code: '3.4.5', text: 'Hydraulic' },
      { kind: 'graded', code: '3.4.6', text: 'Flight controls' },
      { kind: 'graded', code: '3.4.7', text: 'Ice and rain protection' },
      { kind: 'graded', code: '3.4.8', text: 'AP/ A/THR/ FD' },
      { kind: 'graded', code: '3.4.10', text: 'Navigation (GPWS, WX, XPDR)' },
      { kind: 'graded', code: '3.4.11', text: 'FMS, Navigation equipment' },
      { kind: 'graded', code: '3.4.12', text: 'Landing gear and brake system' },
      { kind: 'graded', code: '3.4.13', text: 'Slat and flap system' },
      { kind: 'graded', code: '3.4.14', text: 'APU' },
      { kind: 'subnote', code: '3.6', text: 'Abnormal and emergency procedures.' },
      { kind: 'graded', code: '3.6.1', text: 'Fire drills, including evacuation' },
      { kind: 'graded', code: '3.6.2', text: 'Smoke control and removal' },
      { kind: 'graded', code: '3.6.3', text: 'Engine failures, shutdown and restart' },
      { kind: 'graded', code: '3.6.5', text: 'Wind shear at take-off / landing' },
      { kind: 'graded', code: '3.6.6', text: 'Decompression / Emergency descent' },
      { kind: 'graded', code: '3.6.7', text: 'Incapacitation of flight crew member' },
      { kind: 'graded', code: '3.6.8', text: 'Other emergency procedures' },
      { kind: 'graded', code: '3.6.9', text: '(E)GPWS' },
      { kind: 'graded', code: '3.6.10', text: 'TCAS/ACAS Event' },
      { kind: 'graded', code: '3.6.11', text: 'Stall recovery' },
      { kind: 'subnote', code: '3.8', text: 'Flight manouvres and approaches' },
      { kind: 'graded', code: '* 3.8.1', text: 'Adherence to SIDs, STARs and ATC instructions' },
      { kind: 'graded', code: '* 3.8.3', text: '3D operations to DH/A' },
      { kind: 'graded', code: '* 3.8.3.1', text: 'Manually, without FDs' },
      { kind: 'graded', code: '* 3.8.3.4', text: 'Manually with OEI' },
      { kind: 'graded', code: '* 3.8.4', text: '2D operations to MDH/A' },
      { kind: 'graded', code: '3.8.5', text: 'Circling approach' },
      { kind: 'graded', code: '3.8.6', text: 'Visual approach' },
    ],
  },
  {
    id: 4, title: 'SECTION 4 – Missed Approach Procedures',
    items: [
      { kind: 'graded', code: '4.1', text: 'GA from DH/MDH/ DA/MDA' },
      { kind: 'graded', code: '4.2', text: 'Intermediate GA' },
      { kind: 'graded', code: '4.3', text: 'OEI manual GA from MDA/DA' },
      { kind: 'graded', code: '4.4', text: 'Rejected/Balked landing' },
    ],
  },
  {
    id: 5, title: 'SECTION 5 – Landings',
    items: [
      { kind: 'graded', code: '5.1', text: 'Normal landing' },
      { kind: 'graded', code: '5.3', text: 'Cross wind landing' },
      { kind: 'graded', code: '5.4', text: 'Landing with abnormal flight controls' },
      { kind: 'graded', code: '5.5', text: 'OEI Landing' },
      { kind: 'graded', code: '5.7', text: 'Landing with abnormal landing gear/brakes' },
      { kind: 'graded', code: '5.8', text: 'Overweight landing' },
    ],
  },
  {
    id: 6, title: 'ADDITIONAL OPERATOR QUALIFICATION',
    preamble: {
      leftTitle: 'Low Visibility operations/ CAT II/III',
      left: [
        { kind: 'check', key: 's6_initialQual', label: 'Initial Qualification' },
        { kind: 'check', key: 's6_revalidation', label: 'Revalidation' },
      ],
      right: [
        { kind: 'inputPair', key1: 's6_approachMinimaFt', key2: 's6_approachMinimaM', label: 'Approach minima:', suffix1: 'ft. /', suffix2: 'm' },
        { kind: 'input', key: 's6_takeoffRVR', label: 'Take off RVR:', suffix: 'm' },
      ],
    },
    items: [
      { kind: 'graded', code: 'LVO 1', text: 'RTO at minimum authorized RVR' },
      { kind: 'graded', code: 'LVO 2', text: 'CAT II/III approaches' },
      { kind: 'note', text: 'In simulated instrument flight conditions down to the applicable DH, using flight guidance system.' },
      { kind: 'graded', code: 'LVO 3', text: 'Go-around from DH' },
      { kind: 'note', text: 'The training shall also include a go-around due to (simulated) insufficient RVR, wind shear, aeroplane deviation in excess of approach limits for a successful approach, and ground/airborne equipment failure prior to reaching DH and go around with simulated airborne equipment failure.' },
      { kind: 'graded', code: 'LVO 4', text: 'Landing with visual at DH' },
      { kind: 'note', text: 'With visual reference established at DH following an instrument approach. Depending on the specific flight guidance system, an automatic landing shall be performed.' },
    ],
  },
  {
    id: 7, title: 'ADDITIONAL OPERATOR QUALIFICATION',
    preamble: {
      leftTitle: 'RHS operation',
      left: [
        { kind: 'check', key: 's7_initialQual', label: 'Initial Qualification' },
        { kind: 'check', key: 's7_revalidation', label: 'Revalidation' },
      ],
      belowText: 'When operating in the RHS, the checks required for operating in the LHS must, in addition, be valid and current.',
    },
    items: [
      { kind: 'graded', code: 'RHS 1', text: 'Engine failure after V1' },
      { kind: 'graded', code: 'RHS 2', text: 'Engine out G/A' },
      { kind: 'graded', code: 'RHS 3', text: 'Engine out approach and landing' },
    ],
  },
  {
    id: 8, title: 'SECTION 6 – Non technical skills',
    items: [
      { kind: 'graded', code: '6.1', text: 'Communication COM' },
      { kind: 'graded', code: '6.2', text: 'Leadership & Teamwork LTW' },
      { kind: 'graded', code: '6.3', text: 'Situational Awareness SA' },
      { kind: 'graded', code: '6.4', text: 'Problem Solving and Decision Making PSD' },
      { kind: 'graded', code: '6.5', text: 'Workload Management WLM' },
      { kind: 'graded', code: 'NTS_AVG', text: 'Non technical summary average grade' },
    ],
  },
];

type GradeRow = { repeat: boolean; attempt1: string; attempt2: string };

/* ── Mock license data ── */
const STUDENT_LICENSES: Record<string, string> = {
  '6': 'LIC-2023-0456',
  '7': 'LIC-2024-0781',
  '8': 'LIC-2022-0932',
  '9': 'LIC-2019-1234',
  '10': 'LIC-2024-0555',
  '11': 'LIC-2023-0667',
  '12': 'LIC-2024-0812',
  '13': 'LIC-2022-0943',
  '14': 'LIC-2018-1100',
  '15': 'LIC-2024-0999',
  '16': 'LIC-2023-0345',
  '17': 'LIC-2024-1050',
};

/* ── Mock instructor license data ── */
const INSTRUCTOR_LICENSES: Record<string, string> = {
  '3': 'EXM-2020-0011',
  '4': 'EXM-2021-0027',
  '5': 'EXM-2022-0044',
};

/* ── Styled table cell helpers ── */
const thStyle = "border border-black bg-gray-200 px-2 py-1.5 text-xs font-bold text-center";
const tdStyle = "border border-black px-2 py-1.5 text-xs text-center align-middle";
const inputInCell = "w-full bg-transparent border-0 outline-none text-xs h-6 p-0 text-center";

/* ── Confetti helper ── */
const fireConfetti = () => {
  const duration = 2000;
  const end = Date.now() + duration;
  const frame = () => {
    confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 } });
    confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
};

/* ── PASS/FAIL button component ── */
const PassFailButtons: React.FC<{
  passKey: string;
  failKey: string;
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
}> = ({ passKey, failKey, form, setForm }) => {
  const isPass = !!form[passKey];
  const isFail = !!form[failKey];
  const result = isPass ? 'PASS' : isFail ? 'FAIL' : '';
  return (
    <div className="flex flex-col items-center gap-2" data-passfail-result={result}>
      <div className="flex gap-3 print:hidden" data-pdf-hide="true">
        <button
          type="button"
          onClick={() => {
            setForm(p => ({ ...p, [passKey]: true, [failKey]: false }));
          }}
          className={`px-4 py-1.5 text-xs font-bold rounded border-2 transition-all ${
            isPass
              ? 'bg-green-500 border-green-600 text-white shadow-lg shadow-green-300'
              : 'bg-white border-gray-300 text-gray-700 hover:border-green-400'
          }`}
        >
          PASS
        </button>
        <button
          type="button"
          onClick={() => {
            setForm(p => ({ ...p, [failKey]: true, [passKey]: false }));
          }}
          className={`px-4 py-1.5 text-xs font-bold rounded border-2 transition-all ${
            isFail
              ? 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-300'
              : 'bg-white border-gray-300 text-gray-700 hover:border-red-400'
          }`}
        >
          FAIL <sup>(1)</sup>
        </button>
      </div>
      {/* Visible only in PDF export — colored bold result */}
      <span
        data-pdf-only="true"
        data-passfail-pdf={result}
        className="hidden text-base font-bold"
        style={{ letterSpacing: '0.05em' }}
      >
        {result || '—'}
      </span>
    </div>
  );
};

/* ── Expandable Signature Cell ── */
const InlineSignaturePad: React.FC<{
  value: string;
  onChange: (v: string) => void;
  label: string;
}> = ({ value, onChange, label }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="relative">
      {!expanded ? (
        <div
          data-signature-box="true"
          onClick={() => setExpanded(true)}
          className="h-8 border border-dashed border-gray-400 rounded cursor-pointer flex items-center justify-center hover:bg-gray-50 transition-colors"
        >
          {value ? (
            <img src={value} alt="sig" className="h-7 object-contain" />
          ) : (
            <span className="text-[9px] text-gray-400" data-pdf-hide="true">Нажмите для подписи</span>
          )}
        </div>
      ) : (
        <div className="absolute left-0 top-0 z-50 bg-white border-2 border-black shadow-xl rounded p-2" style={{ width: 340 }}>
          <SignaturePad label={label} value={value} onChange={(v) => { onChange(v); if (v) setExpanded(false); }} width={320} height={120} />
          <Button type="button" variant="outline" size="sm" className="mt-1 w-full text-[10px] h-6" onClick={() => setExpanded(false)}>Закрыть</Button>
        </div>
      )}
    </div>
  );
};

/* ── Attempt Block ── */
const AttemptBlock: React.FC<{
  title: string;
  prefix: string;
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  examiners: RosterPerson[];
  isV2?: boolean;
}> = ({ title, prefix, form, setForm, examiners, isV2 }) => {
  const isFirstAttempt = prefix === 'att1';
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  const chk = (k: string) => !!form[k];

  const [showInstrDropdown, setShowInstrDropdown] = useState(false);
  const [instrSearch, setInstrSearch] = useState('');
  const filteredInstructors = useMemo(() => {
    if (!instrSearch) return examiners;
    const s = instrSearch.toLowerCase();
    return examiners.filter(u => u.fullName.toLowerCase().includes(s) || (u.employeeNumber || '').toLowerCase().includes(s));
  }, [examiners, instrSearch]);

  const selectInstructor = (u: RosterPerson) => {
    setForm(p => ({
      ...p,
      [`${prefix}_examName`]: u.fullName,
      [`${prefix}_examLicense`]: u.licenseNumber || INSTRUCTOR_LICENSES[u.id] || '',
    }));
    setShowInstrDropdown(false);
    setInstrSearch('');
  };

  return (
    <div className="mb-2">
      <p className="font-bold text-sm mb-1">{title}</p>
      <div className="flex gap-0">
        <div className="flex-1 grid grid-cols-3 gap-4">
          <div>
            <p className="text-[11px] font-bold mb-1">Seating position</p>
            {['LHS', 'RHS', 'LHS & RHS'].map(v => (
              <label key={v} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                <Checkbox checked={chk(`${prefix}_seat_${v}`)} onCheckedChange={val => set(`${prefix}_seat_${v}`, !!val)} />
                {v}
              </label>
            ))}
          </div>
          <div>
            <p className="text-[11px] font-bold mb-1">Flight Duties</p>
            {['PF', 'PM', 'PF & PM'].map(v => (
              <label key={v} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                <Checkbox checked={chk(`${prefix}_duty_${v}`)} onCheckedChange={val => set(`${prefix}_duty_${v}`, !!val)} />
                {v}
              </label>
            ))}
          </div>
          <div>
            <p className="text-[11px] font-bold mb-1">IR/PBN Qualification</p>
            {(isV2 ? ['CAT I', 'CAT II/III', 'PBN: RNP APCH'] : ['CAT I', 'CAT II/III', 'PBN: RNP APCH completed']).map(v => (
              <label key={v} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                <Checkbox checked={chk(`${prefix}_ir_${v}`)} onCheckedChange={val => set(`${prefix}_ir_${v}`, !!val)} />
                {v}
              </label>
            ))}
          </div>
        </div>
        {/* Right: RESULT box */}
        <div className="border-2 border-black px-3 py-1.5 flex flex-col items-center justify-center ml-4 min-w-[150px]">
          <p className="font-bold text-sm mb-1">RESULT</p>
          <PassFailButtons passKey={`${prefix}_pass`} failKey={`${prefix}_fail`} form={form} setForm={setForm} />
        </div>
      </div>

      {/* Examiner table */}
      <table className="w-full border-collapse mt-2">
        <thead>
          <tr>
            <th className={thStyle} style={{ width: '25%' }}>Examiner name</th>
            <th className={thStyle} style={{ width: '25%' }}>№ License and issue</th>
            <th className={thStyle} style={{ width: '25%' }}>Signature</th>
            <th className={thStyle} style={{ width: '25%' }}>Data</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={tdStyle}>
              <div className="relative">
                <input
                  className={inputInCell}
                  data-pdf-translit-name="true"
                  value={form[`${prefix}_examName`] || ''}
                  onFocus={() => setShowInstrDropdown(true)}
                  onChange={e => {
                    set(`${prefix}_examName`, e.target.value);
                    setInstrSearch(e.target.value);
                    setShowInstrDropdown(true);
                  }}
                  placeholder="Выберите инструктора..."
                />
                {showInstrDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowInstrDropdown(false)} />
                    <div className="absolute left-0 top-7 z-50 bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto w-72">
                      {filteredInstructors.map(u => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => selectInstructor(u)}
                          className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-50 flex justify-between items-center"
                        >
                          <span className="font-medium">{u.fullName}</span>
                          <span className="text-gray-400">{u.employeeNumber}</span>
                        </button>
                      ))}
                      {filteredInstructors.length === 0 && (
                        <div className="px-3 py-2 text-xs text-gray-400">Не найдено</div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </td>
            <td className={tdStyle}><input className={inputInCell} value={form[`${prefix}_examLicense`] || ''} onChange={e => set(`${prefix}_examLicense`, e.target.value)} /></td>
            <td className={tdStyle}>
              <InlineSignaturePad value={form[`${prefix}_examSig`] || ''} onChange={v => set(`${prefix}_examSig`, v)} label="Подпись экзаменатора" />
            </td>
            <td className={tdStyle}><input className={inputInCell} type="date" value={form[`${prefix}_examDate`] || ''} onChange={e => set(`${prefix}_examDate`, e.target.value)} /></td>
          </tr>
        </tbody>
      </table>

      {/* Examiner Report */}
      <p className="font-bold text-xs mt-3 mb-2">Examiner Report</p>
      <textarea
        className={`w-full border border-black rounded-none text-xs p-1.5 resize-none bg-transparent ${isFirstAttempt ? 'min-h-[64px]' : 'min-h-[70px]'}`}
        value={form[`${prefix}_report`] || ''}
        onChange={e => set(`${prefix}_report`, e.target.value)}
      />
    </div>
  );
};
const CreateExamDocument: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedUserId = searchParams.get('userId');
  const isV2 = searchParams.get('docType') === 'OPCLPCV2';
  const preselectedUser = preselectedUserId ? users.find(u => u.id === preselectedUserId) : null;

  const { trainees, examiners } = usePilotsRoster();
  const cadets = trainees;

  const printRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  const [form, setForm] = useState<Record<string, any>>({
    selectedUserId: preselectedUserId || '',
    traineeName: preselectedUser?.fullName || '',
    staffNo: preselectedUser?.employeeNumber || '',
    rankCPT: false,
    rankFO: false,
    licenseNumber: preselectedUserId ? (STUDENT_LICENSES[preselectedUserId] || '') : '',
    date: new Date().toISOString().split('T')[0],
    operator: 'MY FREIGHTER',
    aircraftType: preselectedUser?.aircraftType || '',
    totalHours: '',
    fstdOperator: '',
    additionalComments: '',
    operatorCheck: false,
    licenseCheck: false,
    profCheck: {} as Record<string, boolean>,
    instrRating: {} as Record<string, boolean>,
    otherCheck: {} as Record<string, boolean>,
  });

  const activeSections = isV2 ? SECTIONS_V2 : SECTIONS;

  const [sectionChecks, setSectionChecks] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    [...SECTIONS, ...SECTIONS_V2].forEach(s => s.items.forEach(item => {
      if (item.kind === 'graded') init[item.code] = false;
    }));
    return init;
  });

  const [grades, setGrades] = useState<Record<string, GradeRow>>(() => {
    const init: Record<string, GradeRow> = {};
    [...SECTIONS, ...SECTIONS_V2].forEach(s => s.items.forEach(item => {
      if (item.kind === 'graded') init[item.code] = { repeat: false, attempt1: '', attempt2: '' };
    }));
    return init;
  });

  const [traineeSignature, setTraineeSignature] = useState('');
  const [headSignature, setHeadSignature] = useState('');
  const [viewMode, setViewMode] = useState<'full' | 'simple'>('full');
  const isSimple = viewMode === 'simple';

  // Auto-fill examiner fields if current user is an instructor
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === 'instructor') {
      setForm(p => {
        const next = { ...p };
        let changed = false;
        (['att1', 'att2'] as const).forEach(prefix => {
          if (!p[`${prefix}_examName`]) {
            next[`${prefix}_examName`] = currentUser.fullName;
            changed = true;
          }
          if (!p[`${prefix}_examLicense`]) {
            next[`${prefix}_examLicense`] = INSTRUCTOR_LICENSES[currentUser.id] || '';
            changed = true;
          }
        });
        return changed ? next : p;
      });
    }
    if (currentUser.role === 'training_manager' || currentUser.role === 'admin') {
      setForm(p => p.headName ? p : ({ ...p, headName: currentUser.fullName }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const set = (key: string, val: any) => setForm(p => ({ ...p, [key]: val }));
  const toggleCheck = (item: string) => setSectionChecks(p => ({ ...p, [item]: !p[item] }));
  const setGrade = (item: string, field: keyof GradeRow, val: string | boolean) =>
    setGrades(p => ({ ...p, [item]: { ...p[item], [field]: val } }));

  const selectStudent = (u: typeof cadets[0]) => {
    setForm(p => ({
      ...p,
      selectedUserId: u.id,
      traineeName: u.fullName,
      staffNo: u.employeeNumber,
      licenseNumber: u.licenseNumber || STUDENT_LICENSES[u.id] || '',
      aircraftType: u.aircraftType || p.aircraftType,
    }));
    setShowStudentDropdown(false);
    setStudentSearch('');
  };

  const filteredCadets = useMemo(() => {
    if (!studentSearch) return cadets;
    const s = studentSearch.toLowerCase();
    return cadets.filter(u => u.fullName.toLowerCase().includes(s) || u.employeeNumber.toLowerCase().includes(s));
  }, [cadets, studentSearch]);

  const generatePDF = useCallback(async () => {
    if (!printRef.current) return;
    setGenerating(true);

    // We render an off-screen CLONE so:
    //  • width is fixed to 794px (A4 @ ~96dpi)
    //  • inputs/selects/textareas become plain text (so values render reliably)
    //  • page-break markers can be replaced by page boundaries
    let host: HTMLDivElement | null = null;
    try {
      const PAGE_WIDTH_PX = 794; // A4 width @ 96dpi

      const source = printRef.current;
      const clone = source.cloneNode(true) as HTMLElement;
      clone.style.width = `${PAGE_WIDTH_PX}px`;
      clone.style.maxWidth = `${PAGE_WIDTH_PX}px`;
      clone.style.margin = '0';
      clone.style.boxShadow = 'none';
      clone.style.boxSizing = 'border-box';
      clone.style.background = '#ffffff';
      clone.style.color = '#000000';

      // Replace form controls in the clone with their current rendered values
      const srcInputs = source.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select');
      const cloneInputs = clone.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select');
      srcInputs.forEach((src, i) => {
        const dst = cloneInputs[i];
        if (!dst) return;

        if (src instanceof HTMLInputElement && (src.type === 'checkbox' || src.type === 'radio')) {
          const span = document.createElement('span');
          const checked = src.checked;
          span.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;min-width:14px;min-height:14px;border:1.5px solid #000000;border-radius:9999px;background:${checked ? '#000000' : '#ffffff'};vertical-align:middle;box-sizing:border-box;position:relative;line-height:14px;`;
          if (checked) {
            span.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" style="display:block;flex:0 0 auto;"><path d="M2.3 6.2L4.8 8.7L9.7 3.3" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          }
          dst.parentElement?.replaceChild(span, dst);
          return;
        }

        if (src instanceof HTMLSelectElement) {
          const span = document.createElement('span');
          span.textContent = src.value || '';
          span.style.cssText = 'display:inline-block;font:inherit;color:#000;padding:0 4px;text-align:center;width:100%;';
          dst.parentElement?.replaceChild(span, dst);
          return;
        }

        if (src instanceof HTMLTextAreaElement) {
          const div = document.createElement('div');
          const sourceHeight = Math.max(src.getBoundingClientRect().height, src.scrollHeight, 44);
          div.textContent = src.value || '';
          div.style.cssText = `white-space:pre-wrap;font:inherit;color:#000;padding:4px 6px;min-height:${sourceHeight}px;border:1px solid #000;background:#fff;box-sizing:border-box;`;
          dst.parentElement?.replaceChild(div, dst);
          return;
        }

        // Plain input (text/date/etc.)
        const span = document.createElement('span');
        let val = src.value || '';
        if (src.type === 'date' && val) {
          // Show DD.MM.YYYY for nicer print
          const [y, m, d] = val.split('-');
          if (y && m && d) val = `${d}.${m}.${y}`;
        }
        if (src.getAttribute('data-pdf-translit-name') === 'true' && val) {
          val = transliterateName(val);
        }
        span.textContent = val;
        span.style.cssText = 'display:inline-block;font:inherit;color:#000;padding:0 2px;min-height:14px;width:100%;';
        dst.parentElement?.replaceChild(span, dst);
      });

      // Render Radix checkboxes as black round circles with a centered white check when checked
      clone.querySelectorAll<HTMLElement>('[role="checkbox"]').forEach((el) => {
        const checked = el.getAttribute('aria-checked') === 'true' || el.getAttribute('data-state') === 'checked';
        el.style.width = '14px';
        el.style.height = '14px';
        el.style.minWidth = '14px';
        el.style.minHeight = '14px';
        el.style.border = '1.5px solid #000000';
        el.style.borderRadius = '9999px';
        el.style.background = checked ? '#000000' : '#ffffff';
        el.style.display = 'inline-flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.verticalAlign = 'middle';
        el.style.boxSizing = 'border-box';
        el.style.position = 'relative';
        el.style.padding = '0';
        el.style.lineHeight = '14px';
        el.innerHTML = checked
          ? '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" style="display:block;flex:0 0 auto;"><path d="M2.3 6.2L4.8 8.7L9.7 3.3" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : '';
      });

      // Remove dashed border from signature placeholders in PDF
      clone.querySelectorAll<HTMLElement>('[data-signature-box="true"]').forEach((el) => {
        el.style.border = '0';
        el.style.background = 'transparent';
      });

      // Hide buttons / dropdown popovers and "Очистить" UI from the clone
      clone.querySelectorAll<HTMLElement>('button').forEach((b) => {
        // Keep nothing — the document is read-only when exported
        b.style.display = 'none';
      });
      clone.querySelectorAll<HTMLElement>('.print\\:hidden').forEach((el) => { el.style.display = 'none'; });
      // Hide elements explicitly marked as not for PDF
      clone.querySelectorAll<HTMLElement>('[data-pdf-hide="true"]').forEach((el) => { el.style.display = 'none'; });
      // Show elements that are PDF-only (PASS/FAIL bold text)
      clone.querySelectorAll<HTMLElement>('[data-pdf-only="true"]').forEach((el) => {
        el.classList.remove('hidden');
        el.style.display = 'inline-block';
        const result = el.getAttribute('data-passfail-pdf');
        if (result === 'PASS') {
          el.style.background = '#d4f5d4';
          el.style.color = '#0a5d0a';
          el.style.padding = '4px 14px';
          el.style.borderRadius = '4px';
        } else if (result === 'FAIL') {
          el.style.background = '#fbd5d5';
          el.style.color = '#8a1414';
          el.style.padding = '4px 14px';
          el.style.borderRadius = '4px';
        } else {
          el.style.color = '#000';
        }
      });

      // Hide the in-document header — we'll render a fresh header on every PDF page
      const cloneHeader = clone.querySelector<HTMLElement>('[data-doc-header="true"]');
      if (cloneHeader) cloneHeader.style.display = 'none';
      clone.style.paddingTop = '8px';
      clone.querySelector<HTMLElement>('[data-check-type-row="true"]')?.style.setProperty('margin-top', '0', 'important');

      // Collapse page-break markers to zero height before measuring them.
      // This keeps the PDF cut exactly at the visual boundary, without shifting content after capture.
      const cloneMarkers = Array.from(clone.querySelectorAll<HTMLElement>('[data-page-break="true"]'));
      cloneMarkers.forEach((el) => {
        if (el.tagName.toLowerCase() === 'tr') {
          el.style.setProperty('height', '0', 'important');
          el.style.setProperty('visibility', 'hidden', 'important');
          el.style.setProperty('border', '0', 'important');
          el.querySelectorAll<HTMLElement>('td, th, div, span').forEach((child) => {
            child.style.setProperty('height', '0', 'important');
            child.style.setProperty('min-height', '0', 'important');
            child.style.setProperty('margin', '0', 'important');
            child.style.setProperty('padding', '0', 'important');
            child.style.setProperty('border', '0', 'important');
            child.style.setProperty('line-height', '0', 'important');
            child.style.setProperty('overflow', 'hidden', 'important');
          });
        } else {
          el.style.setProperty('display', 'block', 'important');
          el.style.setProperty('height', '0', 'important');
          el.style.setProperty('min-height', '0', 'important');
          el.style.setProperty('margin', '0', 'important');
          el.style.setProperty('padding', '0', 'important');
          el.style.setProperty('border', '0', 'important');
          el.style.setProperty('line-height', '0', 'important');
          el.style.setProperty('overflow', 'hidden', 'important');
          Array.from(el.children).forEach((child) => ((child as HTMLElement).style.display = 'none'));
        }
      });

      // Place clone off-screen
      host = document.createElement('div');
      host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;background:#ffffff;z-index:-1;`;
      host.appendChild(clone);
      document.body.appendChild(host);

      // Wait two frames so layout settles after marker collapsing
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      // Compute marker offsets after collapsing, so cuts match the final captured layout
      const cloneRect = clone.getBoundingClientRect();
      const markerOffsets = cloneMarkers.map((el) => el.getBoundingClientRect().top - cloneRect.top);

      const canvas = await html2canvas(clone, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: PAGE_WIDTH_PX,
        height: clone.scrollHeight,
        windowWidth: PAGE_WIDTH_PX,
        windowHeight: clone.scrollHeight,
      });

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const pxPerMm = canvas.width / pdfW;
      const pxPerCssPx = canvas.width / (cloneRect.width || PAGE_WIDTH_PX);

      // Use manual page-break markers so pages split exactly where designed.
      const breakPxs: number[] = markerOffsets
        .map((off) => Math.round(off * pxPerCssPx))
        .filter((v) => v > 0 && v < canvas.height)
        .sort((a, b) => a - b);

      const cuts = [0, ...breakPxs, canvas.height];
      const totalPages = cuts.length - 1;

      // Format date as DD.MM.YYYY for footer
      const formatDate = (iso?: string) => {
        if (!iso) return '';
        const [y, m, d] = iso.split('-');
        return y && m && d ? `${d}.${m}.${y}` : iso;
      };
      const footerDate = formatDate(form.date) || formatDate(new Date().toISOString().split('T')[0]);
      const docNumberText = form.docNumber || 'MF.FLT3-03-01';

      // Preload logo as data URL so html2canvas captures it reliably
      const logoDataUrl: string = await new Promise((resolve) => {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            try {
              const c = document.createElement('canvas');
              c.width = img.naturalWidth; c.height = img.naturalHeight;
              c.getContext('2d')!.drawImage(img, 0, 0);
              resolve(c.toDataURL('image/png'));
            } catch { resolve(companyLogo); }
          };
          img.onerror = () => resolve(companyLogo);
          img.src = companyLogo;
        } catch { resolve(companyLogo); }
      });

      // Header HTML (rebuilt for each page) — mirrors on-screen CompanyHeader
      const buildHeaderHtml = () => `
        <div style="width:${PAGE_WIDTH_PX}px;background:#fff;font-family:'Segoe UI',Arial,sans-serif;box-sizing:border-box;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;">
            <div style="font-size:14px;font-weight:700;letter-spacing:0.04em;color:#000;white-space:nowrap;flex:0 0 auto;min-width:160px;">${docNumberText}</div>
            <div style="flex:1;display:flex;align-items:center;justify-content:center;">
              <img src="${logoDataUrl}" alt="logo" style="height:48px;object-fit:contain;display:block;" />
            </div>
            <div style="font-size:14px;font-weight:700;letter-spacing:0.04em;color:#000;text-align:right;white-space:nowrap;flex:0 0 auto;min-width:160px;">ЗАДАНИЯ НА ТРЕНИРОВКУ ППЧЛЭ</div>
          </div>
          <div style="height:3px;background:#dc2626;margin:0 8px;"></div>
        </div>`;

      const buildFooterHtml = (pageNo: number, total: number) => `
        <div style="width:${PAGE_WIDTH_PX}px;background:#fff;font-family:'Segoe UI',Arial,sans-serif;padding:14px 32px 22px;box-sizing:border-box;border-top:1px solid #000;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;font-size:11px;color:#000;line-height:1;">
          <span style="text-align:left;">${footerDate}</span>
          <span style="text-align:center;font-style:italic;">uncontrolled copy</span>
          <span style="text-align:right;">Страница ${pageNo} из ${total}</span>
        </div>`;

      const renderHtmlToCanvas = async (html: string) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_WIDTH_PX}px;background:#fff;`;
        wrap.innerHTML = html;
        document.body.appendChild(wrap);
        await new Promise(requestAnimationFrame);
        const c = await html2canvas(wrap.firstElementChild as HTMLElement, {
          scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false,
          width: PAGE_WIDTH_PX, windowWidth: PAGE_WIDTH_PX,
        });
        document.body.removeChild(wrap);
        return c;
      };

      const headerCanvas = await renderHtmlToCanvas(buildHeaderHtml());
      const headerMmH = (headerCanvas.height / pxPerMm);

      let firstPage = true;
      let pageNoCounter = 0;
      // Pre-compute footer height (constant)
      const probeFooter = await renderHtmlToCanvas(buildFooterHtml(1, 1));
      const footerMmH = probeFooter.height / pxPerMm;
      const availableH = pdfH - headerMmH - footerMmH - 4; // mm
      const availablePx = Math.floor(availableH * pxPerMm); // px in source canvas

      // First pass: build the list of (startY, endY) chunks at full width.
      // Respect manual page breaks first, then auto-split tall chunks by availablePx.
      const chunks: { startY: number; endY: number }[] = [];
      for (let i = 0; i < cuts.length - 1; i++) {
        let s = cuts[i];
        const e = cuts[i + 1];
        if (e - s <= 0) continue;
        while (e - s > availablePx) {
          chunks.push({ startY: s, endY: s + availablePx });
          s += availablePx;
        }
        if (e - s > 0) chunks.push({ startY: s, endY: e });
      }
      const totalPagesActual = chunks.length;

      for (const { startY, endY } of chunks) {
        const sectionH = endY - startY;
        pageNoCounter++;
        const footerCanvas = await renderHtmlToCanvas(buildFooterHtml(pageNoCounter, totalPagesActual));

        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = sectionH;
        const ctx = slice.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, slice.width, slice.height);
        ctx.drawImage(canvas, 0, startY, canvas.width, sectionH, 0, 0, canvas.width, sectionH);

        const sectionMmH = sectionH / pxPerMm;

        if (!firstPage) pdf.addPage();
        pdf.addImage(headerCanvas.toDataURL('image/png'), 'PNG', 0, 0, pdfW, headerMmH);
        pdf.addImage(slice.toDataURL('image/png'), 'PNG', 0, headerMmH + 2, pdfW, sectionMmH);
        pdf.addImage(footerCanvas.toDataURL('image/png'), 'PNG', 0, pdfH - footerMmH, pdfW, footerMmH);
        firstPage = false;
      }

      const fileName = `Skill_Test_${(form.traineeName || 'Document').replace(/\s/g, '_')}_${form.date || 'draft'}.pdf`;
      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      try { window.open(url, '_blank', 'noopener'); } catch {}
      setTimeout(() => URL.revokeObjectURL(url), 8000);

      toast.success('PDF успешно сгенерирован!');
    } catch (err: any) {
      console.error('PDF generation failed:', err);
      toast.error(`Ошибка генерации PDF: ${err?.message || 'неизвестная ошибка'}`);
    } finally {
      if (host && host.parentNode) host.parentNode.removeChild(host);
      setGenerating(false);
    }
  }, [form.traineeName, form.date, form.docNumber]);

  return (
    <div className="p-4 max-w-5xl mx-auto animate-fade-in">
      {/* toolbar */}
      <div className="flex items-center justify-between mb-4 print:hidden">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" /> Назад
        </button>
        <div className="flex gap-2 items-center">
          {/* View mode toggle */}
          <div className="inline-flex rounded-lg border border-input bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('full')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'full' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Полная форма
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simple')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'simple' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Упрощённая
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => toast.success('Черновик сохранён')}>
            <Save className="w-4 h-4 mr-1.5" /> Сохранить черновик
          </Button>
          <Button size="sm" onClick={generatePDF} disabled={generating}>
            <Download className="w-4 h-4 mr-1.5" /> {generating ? 'Генерация...' : 'Скачать PDF'}
          </Button>
        </div>
      </div>

      {isSimple && (
        <SimpleExamForm
          form={form}
          setForm={setForm}
          cadets={cadets}
          filteredCadets={filteredCadets}
          studentSearch={studentSearch}
          setStudentSearch={setStudentSearch}
          showStudentDropdown={showStudentDropdown}
          setShowStudentDropdown={setShowStudentDropdown}
          selectStudent={selectStudent}
          set={set}
          grades={grades}
          setGrade={setGrade}
          traineeSignature={traineeSignature}
          setTraineeSignature={setTraineeSignature}
          headSignature={headSignature}
          setHeadSignature={setHeadSignature}
          printRef={{ current: null } as React.RefObject<HTMLDivElement>}
          examiners={examiners}
          isV2={isV2}
        />
      )}
      <div
        aria-hidden={isSimple ? 'true' : undefined}
        style={isSimple ? { position: 'fixed', left: '-100000px', top: 0, width: 794, pointerEvents: 'none', opacity: 0 } : undefined}
      >
      <div ref={printRef} className="bg-white text-black shadow-lg overflow-hidden exam-doc"
        style={{ width: 794, margin: '0 auto', fontFamily: "'Segoe UI', Arial, sans-serif", padding: '32px 56px' }}>

        {/* Scoped styling: render all document checkboxes as black round circles with a centered check when selected */}
        <style>{`
          .exam-doc [role="checkbox"],
          .exam-doc input[type="radio"] {
            width: 14px !important;
            height: 14px !important;
            min-width: 14px !important;
            min-height: 14px !important;
            border-radius: 9999px !important;
            border: 1.5px solid #000000 !important;
            background: #ffffff !important;
            box-sizing: border-box !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            padding: 0 !important;
            color: #000000 !important;
            accent-color: #000000 !important;
            vertical-align: middle !important;
          }
          .exam-doc [role="checkbox"][data-state="checked"],
          .exam-doc input[type="radio"]:checked {
            background: #000000 !important;
            color: #ffffff !important;
          }
          .exam-doc [role="checkbox"] svg {
            width: 10px !important;
            height: 10px !important;
            display: block !important;
            margin: 0 !important;
            flex: 0 0 auto !important;
            transform: none !important;
          }
          .exam-doc [role="checkbox"] svg path,
          .exam-doc [role="checkbox"] svg polyline {
            stroke-width: 3 !important;
          }
          .exam-doc label {
            align-items: flex-start !important;
            line-height: 1.25 !important;
          }
          .exam-doc label > [role="checkbox"],
          .exam-doc label > input[type="radio"],
          .exam-doc label > span:first-child {
            margin-top: 2px !important;
            flex: 0 0 auto !important;
          }
        `}</style>

        {/* ── Company Header (hidden in PDF clone — replaced by per-page header) ── */}
        <div data-doc-header="true">
          <CompanyHeader
            className="mb-1"
            documentNumber={form.docNumber || 'MF.FLT3-03-01'}
            onNumberChange={(v) => set('docNumber', v)}
          />
        </div>


        {/* ── Check type row ── */}
        <div className="flex justify-center gap-12 mb-3 mt-1" data-check-type-row="true">
          <label className="flex items-center gap-2 text-base font-bold cursor-pointer">
            <Checkbox checked={!!form.operatorCheck} onCheckedChange={v => set('operatorCheck', !!v)} />
            OPERATOR'S PROFICIENCY CHECK
          </label>
          <label className="flex items-center gap-2 text-base font-bold cursor-pointer">
            <Checkbox checked={!!form.licenseCheck} onCheckedChange={v => set('licenseCheck', !!v)} />
            LICENSE PROFICIENCY CHECK
          </label>
        </div>

        {/* ── checkbox groups ── */}
        {isV2 ? (() => {
          const profItems = ['ATPL', 'CPL', 'TYPE RATING INITIAL', 'TYPE CONVERSION', 'TYPE RATING REVALIDATION', 'TYPE RATING RENEWAL', 'UPGRADE TO COMMAND'];
          const half = Math.ceil(profItems.length / 2);
          const profLeft = profItems.slice(0, half);
          const profRight = profItems.slice(half);
          return (
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="col-span-2">
                <p className="text-xs font-bold mb-1.5 text-center">PROFICIENCY CHECK</p>
                <div className="grid grid-cols-2 gap-x-4">
                  <div>
                    {profLeft.map(item => (
                      <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                        <Checkbox checked={!!form.profCheck?.[item]} onCheckedChange={v => set('profCheck', { ...form.profCheck, [item]: !!v })} />
                        {item}
                      </label>
                    ))}
                  </div>
                  <div>
                    {profRight.map(item => (
                      <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                        <Checkbox checked={!!form.profCheck?.[item]} onCheckedChange={v => set('profCheck', { ...form.profCheck, [item]: !!v })} />
                        {item}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs font-bold mb-1.5">INSTRUMENT RATING</p>
                {['REVALIDATION', 'RENEWAL'].map(item => (
                  <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                    <Checkbox checked={!!form.instrRating?.[item]} onCheckedChange={v => set('instrRating', { ...form.instrRating, [item]: !!v })} />
                    {item}
                  </label>
                ))}
              </div>
              <div>
                <p className="text-xs font-bold mb-1.5">SPECIAL QUALIFICATIONS</p>
                {['CAT-II/III', 'RHS'].map(item => (
                  <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                    <Checkbox checked={!!form.otherCheck?.[item]} onCheckedChange={v => set('otherCheck', { ...form.otherCheck, [item]: !!v })} />
                    {item}
                  </label>
                ))}
              </div>
            </div>
          );
        })() : (
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs font-bold mb-1.5">PROFICIENCY CHECK</p>
              {['ATPL / CPL', 'TYPE RATING INITIAL', 'TYPE CONVERSION', 'TYPE RATING REVALIDATION', 'TYPE RATING RENEWAL', 'UPGRADE TO COMMAND'].map(item => (
                <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                  <Checkbox checked={!!form.profCheck?.[item]} onCheckedChange={v => set('profCheck', { ...form.profCheck, [item]: !!v })} />
                  {item}
                </label>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold mb-1.5">INSTRUMENT RATING</p>
              {['REVALIDATION', 'RENEWAL', 'CAT-II/III'].map(item => (
                <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                  <Checkbox checked={!!form.instrRating?.[item]} onCheckedChange={v => set('instrRating', { ...form.instrRating, [item]: !!v })} />
                  {item}
                </label>
              ))}
            </div>
            <div>
              <p className="text-xs font-bold mb-1.5">OTHER</p>
              {['RHS'].map(item => (
                <label key={item} className="flex items-center gap-1.5 text-[11px] mb-1 cursor-pointer">
                  <Checkbox checked={!!form.otherCheck?.[item]} onCheckedChange={v => set('otherCheck', { ...form.otherCheck, [item]: !!v })} />
                  {item}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ── Table 1: Trainee Name / Rank / License / Data ── */}
        <table className="w-full border-collapse mb-0">
          <thead>
            <tr>
              <th className={thStyle} style={{ width: '30%' }}>Trainee Name and Staff No.</th>
              <th className={thStyle} style={{ width: '30%' }}>Rank</th>
              <th className={thStyle} style={{ width: '20%' }}>№ License and issue</th>
              <th className={thStyle} style={{ width: '20%' }}>Data</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={tdStyle}>
                <div className="relative">
                  <input
                    className={inputInCell}
                    data-pdf-translit-name="true"
                    value={form.traineeName}
                    onFocus={() => setShowStudentDropdown(true)}
                    onChange={e => {
                      set('traineeName', e.target.value);
                      setStudentSearch(e.target.value);
                      setShowStudentDropdown(true);
                    }}
                    placeholder="Выберите студента..."
                  />
                  {showStudentDropdown && (
                    <div className="absolute left-0 top-7 z-50 bg-white border border-gray-300 rounded shadow-lg max-h-48 overflow-y-auto w-72">
                      {filteredCadets.map(u => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => selectStudent(u)}
                          className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-50 flex justify-between items-center"
                        >
                          <span className="font-medium">{u.fullName}</span>
                          <span className="text-gray-400">{u.employeeNumber}</span>
                        </button>
                      ))}
                      {filteredCadets.length === 0 && (
                        <div className="px-3 py-2 text-xs text-gray-400">Не найдено</div>
                      )}
                    </div>
                  )}
                </div>
              </td>
              <td className={tdStyle}>
                <div className="flex items-center justify-center gap-4">
                  {['CPT', 'FO'].map(rank => (
                    <label key={rank} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                      <input
                        type="radio"
                        name="rank"
                        checked={form[`rank${rank}`] || false}
                        onChange={() => { set('rankCPT', rank === 'CPT'); set('rankFO', rank === 'FO'); }}
                        className="w-3.5 h-3.5 accent-black"
                      />
                      {rank}
                    </label>
                  ))}
                </div>
              </td>
              <td className={tdStyle}>
                <input className={inputInCell} value={form.licenseNumber || ''} onChange={e => set('licenseNumber', e.target.value)} />
              </td>
              <td className={tdStyle}>
                <input className={inputInCell} type="date" value={form.date} onChange={e => set('date', e.target.value)} />
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── Table 2: Operator / Type / Hours / FSTD ── */}
        <table className="w-full border-collapse mb-4">
          <thead>
            <tr>
              <th className={thStyle} style={{ width: '30%' }}>Operator</th>
              <th className={thStyle} style={{ width: '30%' }}>Type / Variant of aircraft</th>
              <th className={thStyle} style={{ width: '20%' }}>Hours</th>
              <th className={thStyle} style={{ width: '20%' }}>FSTD operator</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={tdStyle}>
                <input className={inputInCell} value={form.operator} onChange={e => set('operator', e.target.value)} />
              </td>
              <td className={tdStyle}>
                <input className={inputInCell} value={form.aircraftType} onChange={e => set('aircraftType', e.target.value)} />
              </td>
              <td className={tdStyle}>
                <input className={inputInCell} value={form.totalHours || ''} onChange={e => set('totalHours', e.target.value)} />
              </td>
              <td className={tdStyle}>
                <input className={inputInCell} value={form.fstdOperator || ''} onChange={e => set('fstdOperator', e.target.value)} />
              </td>
            </tr>
          </tbody>
        </table>

        {/* ── FIRST ATTEMPT ── */}
        <AttemptBlock title="FIRST ATTEMPT ONLY" prefix="att1" form={form} setForm={setForm} examiners={examiners} isV2={isV2} />

        {/* ── SECOND ATTEMPT ── */}
        <AttemptBlock title="SECOND ATTEMPT ONLY" prefix="att2" form={form} setForm={setForm} examiners={examiners} isV2={isV2} />

        {/* ── Page break marker (page 1 ends here when exporting to PDF) ── */}
        <div
          data-page-break="true"
          className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-widest text-gray-400 print:hidden"
        >
          <div className="flex-1 border-t-2 border-dashed border-gray-400" />
          <span>Конец страницы 1</span>
          <div className="flex-1 border-t-2 border-dashed border-gray-400" />
        </div>
        <div className="hidden print:block" style={{ pageBreakAfter: 'always' }} />

        {/* ── Maneuvers / Procedures heading ── */}
        <div className="flex items-end justify-between border-b-2 border-black pb-1 mb-3 mt-2">
          <h2 className="font-bold text-sm">Maneuvers / Procedures</h2>
          <span className="font-bold text-xs">TO BE COMPLETED BY EXAMINER</span>
        </div>

        {/* ── Sections ── */}
        <div className="mt-2">
          {/* Column headers shown once above first section */}
          <table className="w-full border-collapse">
            <colgroup>
              <col style={{ width: 56 }} />
              <col />
              <col style={{ width: 56 }} />
              <col style={{ width: 56 }} />
              <col style={{ width: 56 }} />
            </colgroup>
            <thead>
              <tr>
                <th className="border border-black bg-gray-300 px-2 py-1 text-[10px] font-bold text-center"></th>
                <th className="border border-black bg-gray-300 px-2 py-1 text-[10px] font-bold text-center"></th>
                <th className="border border-black bg-gray-300 px-2 py-1 text-[10px] font-bold text-center">Repeat</th>
                <th className="border border-black bg-gray-300 px-2 py-1 text-[10px] font-bold text-center">Attempt 1 Grade</th>
                <th className="border border-black bg-gray-300 px-2 py-1 text-[10px] font-bold text-center">Attempt 2 Grade</th>
              </tr>
            </thead>
          </table>
          {activeSections.map(section => (
            <React.Fragment key={section.id}>
              {section.id === 8 && (
                <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-widest text-gray-400" data-pdf-hide="true">
                  <div className="flex-1 border-t-2 border-dashed border-gray-400" />
                  <span>Конец страницы 3</span>
                  <div className="flex-1 border-t-2 border-dashed border-gray-400" />
                </div>
              )}
              {(() => { const isPlain = !/^SECTION\s/i.test(section.title); return (
              <div className="mb-3 break-inside-avoid">
                <div className={isPlain
                  ? "px-0 py-1.5 font-bold text-sm tracking-wide"
                  : "bg-gray-200 px-3 py-1.5 font-bold text-xs tracking-wide border border-black"}>
                  {section.title}
                </div>
              {section.preamble && (
                <div className={isPlain ? "px-0 py-2 text-[11px] bg-white" : "border border-black border-t-0 px-3 py-2 text-[11px] bg-white"}>
                  {(section.preamble.left || section.preamble.right) && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        {section.preamble.leftTitle && (
                          <div className="font-bold mb-1">{section.preamble.leftTitle}</div>
                        )}
                        <div className="space-y-1">
                          {section.preamble.left?.map((f, i) => {
                            if (f.kind === 'check') {
                              return (
                                <label key={i} className="flex items-center gap-2 cursor-pointer">
                                  <Checkbox
                                    checked={!!form[f.key]}
                                    onCheckedChange={val => set(f.key, !!val)}
                                  />
                                  <span>{f.label}</span>
                                </label>
                              );
                            }
                            return null;
                          })}
                        </div>
                      </div>
                      <div className="space-y-1">
                        {section.preamble.right?.map((f, i) => {
                          if (f.kind === 'inputPair') {
                            return (
                              <div key={i} className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                                <span className="font-bold">{f.label}</span>
                                <Input value={form[f.key1] || ''} onChange={e => set(f.key1, e.target.value)}
                                  className="h-6 w-12 text-[11px] rounded-none border-0 border-b border-black bg-transparent px-1" />
                                {f.suffix1 && <span>{f.suffix1}</span>}
                                <Input value={form[f.key2] || ''} onChange={e => set(f.key2, e.target.value)}
                                  className="h-6 w-12 text-[11px] rounded-none border-0 border-b border-black bg-transparent px-1" />
                                {f.suffix2 && <span>{f.suffix2}</span>}
                              </div>
                            );
                          }
                          if (f.kind === 'input') {
                            return (
                              <div key={i} className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                                <span className="font-bold">{f.label}</span>
                                <Input value={form[f.key] || ''} onChange={e => set(f.key, e.target.value)}
                                  className="h-6 w-16 text-[11px] rounded-none border-0 border-b border-black bg-transparent px-1" />
                                {f.suffix && <span>{f.suffix}</span>}
                              </div>
                            );
                          }
                          return null;
                        })}
                      </div>
                    </div>
                  )}
                  {section.preamble.belowText && (
                    <div className="mt-2 text-[11px]">{section.preamble.belowText}</div>
                  )}
                </div>
              )}
              <table className="w-full border-collapse">
                <colgroup>
                  <col style={{ width: 56 }} />
                  <col />
                  <col style={{ width: 56 }} />
                  <col style={{ width: 56 }} />
                  <col style={{ width: 56 }} />
                </colgroup>
                <tbody>
                  {section.items.map((item, idx) => {
                    if (item.kind === 'note') {
                      return (
                        <tr key={`note-${section.id}-${idx}`}>
                          <td className="border border-black"></td>
                          <td colSpan={4} className="border border-black py-1 px-2 text-[10.5px] italic bg-gray-50 text-gray-700 whitespace-pre-line">
                            {item.text}
                          </td>
                        </tr>
                      );
                    }
                    if (item.kind === 'subnote') {
                      return (
                        <React.Fragment key={`sub-wrap-${section.id}-${idx}`}>
                        <tr key={`sub-${section.id}-${idx}`} className="bg-gray-100">
                          <td className="border border-black py-1 px-2 text-[11px] font-semibold align-top text-gray-700">{item.code}</td>
                          <td colSpan={4} className="border border-black py-1 px-2 text-[11px] font-medium text-gray-700">
                            {item.text}
                          </td>
                        </tr>
                        </React.Fragment>
                      );
                    }
                    return (
                      <tr key={item.code}>
                        <td className="border border-black py-1 px-2 text-[11px] font-semibold align-top">{item.code}</td>
                        <td className="border border-black py-1 px-2 text-[11px]">{item.text}</td>
                        <td className="border border-black py-1 px-1 text-center">
                          <Checkbox
                            checked={!!grades[item.code]?.repeat}
                            onCheckedChange={val => setGrade(item.code, 'repeat', !!val)}
                            className="mx-auto"
                          />
                        </td>
                        <td className="border border-black py-1 px-1">
                          <select value={grades[item.code]?.attempt1 || ''}
                            onChange={e => setGrade(item.code, 'attempt1', e.target.value)}
                            className="w-full h-5 text-[10px] border-0 bg-transparent text-center outline-none">
                            <option value="">—</option><option value="EX">EX</option><option value="AS">AS</option><option value="S">S</option><option value="BS">BS</option><option value="UNS">UNS</option><option value="N/A">N/A</option>
                          </select>
                        </td>
                        <td className="border border-black py-1 px-1">
                          <select value={grades[item.code]?.attempt2 || ''}
                            onChange={e => setGrade(item.code, 'attempt2', e.target.value)}
                            className="w-full h-5 text-[10px] border-0 bg-transparent text-center outline-none">
                            <option value="">—</option><option value="EX">EX</option><option value="AS">AS</option><option value="S">S</option><option value="BS">BS</option><option value="UNS">UNS</option><option value="N/A">N/A</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              ); })()}
            </React.Fragment>
          ))}
        </div>

        {/* ── Additional comments ── */}
        <div className="mt-4 mb-4">
          <p className="font-bold text-xs mb-1">Additional Comments</p>
          <textarea
            className="w-full border border-black rounded-none text-xs p-2 min-h-[120px] resize-none bg-transparent"
            value={form.additionalComments || ''}
            onChange={e => set('additionalComments', e.target.value)}
          />
        </div>

        {/* ── Trainee block ── */}
        <div className="mb-4">
          <div className="bg-gray-200 px-3 py-1.5 font-bold text-xs tracking-wide border border-black">
            Trainee
          </div>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thStyle} style={{ width: '40%' }}>Name</th>
                <th className={thStyle} style={{ width: '25%' }}>Date</th>
                <th className={thStyle} style={{ width: '35%' }}>Signature</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tdStyle}>
                  <input className={inputInCell} data-pdf-translit-name="true" value={form.traineeName || ''} readOnly />
                </td>
                <td className={tdStyle}>
                  <input className={inputInCell} type="date" value={form.date || ''} onChange={e => set('date', e.target.value)} />
                </td>
                <td className={tdStyle}>
                  <InlineSignaturePad
                    value={traineeSignature}
                    onChange={setTraineeSignature}
                    label="Подпись курсанта"
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <div className="border border-black border-t-0 px-3 py-2 text-[11px] bg-white space-y-1.5">
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox
                checked={!!form.traineeAgree}
                onCheckedChange={v => { set('traineeAgree', !!v); if (v) set('traineeDisagree', false); }}
                className="mt-0.5"
              />
              <span>I confirm that I have been informed of the result of this training/check and agree with the assessment</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox
                checked={!!form.traineeDisagree}
                onCheckedChange={v => { set('traineeDisagree', !!v); if (v) set('traineeAgree', false); }}
                className="mt-0.5"
              />
              <span>I confirm that I have been informed of the result of this training/check; however, I do not agree with the assessment</span>
            </label>
          </div>
        </div>

        {/* ── Head of Training block ── */}
        <div className="mb-4">
          <div className="bg-gray-200 px-3 py-1.5 font-bold text-xs tracking-wide border border-black">
            Head of Training
          </div>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={thStyle} style={{ width: '40%' }}>Name</th>
                <th className={thStyle} style={{ width: '25%' }}>Date</th>
                <th className={thStyle} style={{ width: '35%' }}>Signature</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tdStyle}>
                  <input
                    className={inputInCell}
                    data-pdf-translit-name="true"
                    value={form.headName || ''}
                    onChange={e => set('headName', e.target.value)}
                    placeholder="ФИО"
                  />
                </td>
                <td className={tdStyle}>
                  <input
                    className={inputInCell}
                    type="date"
                    value={form.headDate || new Date().toISOString().split('T')[0]}
                    onChange={e => set('headDate', e.target.value)}
                  />
                </td>
                <td className={tdStyle}>
                  <InlineSignaturePad
                    value={headSignature}
                    onChange={setHeadSignature}
                    label="Подпись начальника"
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <div className="border border-black border-t-0 px-3 py-2 text-[11px] bg-white space-y-1.5">
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox
                checked={!!form.headAuthorized}
                onCheckedChange={v => { set('headAuthorized', !!v); if (v) set('headNotAuthorized', false); }}
                className="mt-0.5"
              />
              <span>The pilot is authorized to proceed to the next phase of training in accordance with the approved training programme</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <Checkbox
                checked={!!form.headNotAuthorized}
                onCheckedChange={v => { set('headNotAuthorized', !!v); if (v) set('headAuthorized', false); }}
                className="mt-0.5"
              />
              <span>The pilot is not authorized to proceed to the next phase of training (reason and/or remedial actions to be specified)</span>
            </label>
          </div>
        </div>





      </div>
      </div>

      {/* Click-away for dropdown */}
      {showStudentDropdown && (
        <div className="fixed inset-0 z-40" onClick={() => setShowStudentDropdown(false)} />
      )}
    </div>
  );
};

export default CreateExamDocument;
