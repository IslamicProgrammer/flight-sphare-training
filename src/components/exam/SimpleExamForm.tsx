import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import SignaturePad from '@/components/SignaturePad';
import { users } from '@/data/mockData';

/* ── Confetti & Fail overlay helpers ── */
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

/* ── Section data (mirrors full form) ── */
type SectionItem =
  | { kind: 'graded'; code: string; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'subnote'; code: string; text: string };

type PreambleField =
  | { kind: 'check'; key: string; label: string }
  | { kind: 'input'; key: string; label: string; suffix?: string }
  | { kind: 'inputPair'; key1: string; key2: string; label: string; suffix1?: string; suffix2?: string };

type SectionPreamble = {
  leftTitle?: string;
  left?: PreambleField[];
  right?: PreambleField[];
  belowText?: string;
};

const SECTIONS_SIMPLE: { id: number; title: string; items: SectionItem[]; preamble?: SectionPreamble }[] = [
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
      { kind: 'graded', code: '* 3.8.1', text: 'Adherence to departure and arrival routes, and ATC instructions' },
      { kind: 'graded', code: '* 3.8.3', text: '3D operations to a decision height (DH) of 200 ft or higher if required by the approach procedure:' },
      { kind: 'graded', code: '* 3.8.3.1', text: 'Manually, without flight director' },
      { kind: 'graded', code: '* 3.8.3.4', text: 'Manually with one engine simulated' },
      { kind: 'note', text: 'inoperative during final approach, either until touchdown or through the complete missed approach procedure (as applicable), starting:\n(i) before passing 1 000 ft above aerodrome level; and\n(ii) after passing 1 000 ft above aerodrome level.' },
      { kind: 'graded', code: '* 3.8.4', text: '2D operations down to MDH/A' },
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

const SECTIONS_SIMPLE_V2: typeof SECTIONS_SIMPLE = [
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

const PROF_CHECK = ['ATPL / CPL', 'TYPE RATING INITIAL', 'TYPE CONVERSION', 'TYPE RATING REVALIDATION', 'TYPE RATING RENEWAL', 'UPGRADE TO COMMAND'];
const PROF_CHECK_V2 = ['ATPL', 'CPL', 'TYPE RATING INITIAL', 'TYPE CONVERSION', 'TYPE RATING REVALIDATION', 'TYPE RATING RENEWAL', 'UPGRADE TO COMMAND'];
const INSTR_RATING = ['REVALIDATION', 'RENEWAL', 'CAT-II/III'];
const INSTR_RATING_V2 = ['REVALIDATION', 'RENEWAL'];
const OTHER_GROUP = ['RHS'];
const OTHER_GROUP_V2 = ['CAT-II/III', 'RHS'];

const INSTRUCTOR_LICENSES: Record<string, string> = {
  '3': 'EXM-2020-0011',
  '4': 'EXM-2021-0027',
  '5': 'EXM-2022-0044',
};

export interface ExamPerson {
  id: string;
  fullName: string;
  employeeNumber: string;
  position?: string;
  aircraftType?: string;
  licenseNumber?: string;
}

interface Props {
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  cadets: ExamPerson[];
  filteredCadets: ExamPerson[];
  studentSearch: string;
  setStudentSearch: (v: string) => void;
  showStudentDropdown: boolean;
  setShowStudentDropdown: (v: boolean) => void;
  selectStudent: (u: ExamPerson) => void;
  set: (key: string, val: any) => void;
  grades: Record<string, { repeat: boolean; attempt1: string; attempt2: string }>;
  setGrade: (item: string, field: 'repeat' | 'attempt1' | 'attempt2', val: string | boolean) => void;
  traineeSignature: string;
  setTraineeSignature: (v: string) => void;
  headSignature: string;
  setHeadSignature: (v: string) => void;
  printRef: React.RefObject<HTMLDivElement>;
  examiners: ExamPerson[];
  isV2?: boolean;
}

const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={className}>
    <label className="block text-sm font-semibold text-foreground mb-2">{label}</label>
    {children}
  </div>
);

const RadioPill: React.FC<{ label: string; checked: boolean; onClick: () => void }> = ({ label, checked, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-4 py-2 rounded-md border text-sm font-medium transition-colors ${
      checked ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-input text-foreground hover:border-primary/50'
    }`}
  >
    {label}
  </button>
);

const CheckRow: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({ label, checked, onChange }) => (
  <label className="flex items-start gap-2 text-sm cursor-pointer mb-2">
    <Checkbox checked={checked} onCheckedChange={(v) => onChange(!!v)} className="mt-0.5 h-3.5 w-3.5 min-h-3.5 min-w-3.5 rounded-full border-foreground bg-card text-primary-foreground data-[state=checked]:bg-foreground data-[state=checked]:border-foreground [&_svg]:h-2.5 [&_svg]:w-2.5 [&_svg]:stroke-[3]" />
    <span className="text-foreground leading-snug">{label}</span>
  </label>
);

/* ── Examiner picker with instructor search ── */
const ExaminerPicker: React.FC<{
  prefix: string;
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  examiners: ExamPerson[];
}> = ({ prefix, form, setForm, examiners }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return examiners;
    const s = search.toLowerCase();
    return examiners.filter(u => u.fullName.toLowerCase().includes(s) || (u.employeeNumber || '').toLowerCase().includes(s));
  }, [examiners, search]);

  const select = (u: ExamPerson) => {
    setForm(p => ({
      ...p,
      [`${prefix}_examName`]: u.fullName,
      [`${prefix}_examLicense`]: u.licenseNumber || INSTRUCTOR_LICENSES[u.id] || '',
    }));
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="relative">
      <Input
        value={form[`${prefix}_examName`] || ''}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setForm(p => ({ ...p, [`${prefix}_examName`]: e.target.value }));
          setSearch(e.target.value);
          setOpen(true);
        }}
        placeholder="Поиск инструктора..."
        className="bg-muted/30"
      />
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 top-11 z-50 bg-card border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
            {filtered.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => select(u)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex justify-between"
              >
                <span>{u.fullName}{u.position ? ` · ${u.position}` : ''}</span>
                <span className="text-muted-foreground text-xs">{u.employeeNumber}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-sm text-muted-foreground">Не найдено</div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

const AttemptSection: React.FC<{
  title: string;
  prefix: string;
  form: Record<string, any>;
  setForm: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  set: (k: string, v: any) => void;
  onFail: () => void;
  examiners: ExamPerson[];
  isV2?: boolean;
}> = ({ title, prefix, form, setForm, set, onFail, examiners, isV2 }) => (
  <div className="border-t border-border pt-6 mt-6">
    <h3 className="text-base font-bold text-foreground mb-4">{title}</h3>

    <Field label="Date" className="mb-5">
      <Input type="date" value={form[`${prefix}_date`] || ''} onChange={(e) => set(`${prefix}_date`, e.target.value)} className="bg-muted/30" />
    </Field>

    <div className="grid grid-cols-4 gap-6 mb-5">
      <div>
        <p className="text-sm font-semibold text-muted-foreground mb-3">Seating Position</p>
        {['LHS', 'RHS', 'LHS & RHS'].map((v) => (
          <CheckRow key={v} label={v} checked={!!form[`${prefix}_seat_${v}`]} onChange={(c) => set(`${prefix}_seat_${v}`, c)} />
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold text-muted-foreground mb-3">Flight Duties</p>
        {['PF', 'PM', 'PF & PM'].map((v) => (
          <CheckRow key={v} label={v} checked={!!form[`${prefix}_duty_${v}`]} onChange={(c) => set(`${prefix}_duty_${v}`, c)} />
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold text-muted-foreground mb-3">IR/PBN Privileges</p>
        {(isV2 ? ['CAT I', 'CAT II/III', 'PBN: RNP APCH'] : ['CAT I', 'CAT II/III', 'PBN: RNP APCH completed']).map((v) => (
          <CheckRow key={v} label={v} checked={!!form[`${prefix}_ir_${v}`]} onChange={(c) => set(`${prefix}_ir_${v}`, c)} />
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold text-muted-foreground mb-3">Result</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setForm(p => ({ ...p, [`${prefix}_pass`]: true, [`${prefix}_fail`]: false }));
              fireConfetti();
            }}
            className={`px-4 py-2 rounded-md border-2 text-sm font-bold transition-all ${
              form[`${prefix}_pass`]
                ? 'bg-green-500 border-green-600 text-white shadow-lg shadow-green-300'
                : 'bg-card border-input text-foreground hover:border-green-400'
            }`}
          >
            PASS
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(p => ({ ...p, [`${prefix}_fail`]: true, [`${prefix}_pass`]: false }));
              onFail();
            }}
            className={`px-4 py-2 rounded-md border-2 text-sm font-bold transition-all ${
              form[`${prefix}_fail`]
                ? 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-300'
                : 'bg-card border-input text-foreground hover:border-red-400'
            }`}
          >
            FAIL
          </button>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-6 mb-5">
      <Field label="Examiner name">
        <ExaminerPicker prefix={prefix} form={form} setForm={setForm} examiners={examiners} />
      </Field>
      <Field label="№ License and issue">
        <Input value={form[`${prefix}_examLicense`] || ''} onChange={(e) => set(`${prefix}_examLicense`, e.target.value)} className="bg-muted/30" />
      </Field>
    </div>

    <Field label="Examiner Report">
      <textarea
        className="w-full min-h-[120px] rounded-md border border-input bg-muted/30 p-3 text-sm resize-y"
        value={form[`${prefix}_report`] || ''}
        onChange={(e) => set(`${prefix}_report`, e.target.value)}
      />
    </Field>
  </div>
);

/* ── Section preamble (Low Vis Ops, RHS) ── */
const SectionPreambleBlock: React.FC<{
  preamble: SectionPreamble;
  form: Record<string, any>;
  set: (k: string, v: any) => void;
}> = ({ preamble, form, set }) => (
  <div className="rounded-lg bg-muted/30 border border-border p-4 mb-4 text-sm">
    {(preamble.left || preamble.right) && (
      <div className="grid grid-cols-2 gap-6">
        <div>
          {preamble.leftTitle && <div className="font-semibold mb-2">{preamble.leftTitle}</div>}
          <div className="space-y-1">
            {preamble.left?.map((f, i) =>
              f.kind === 'check' ? (
                <CheckRow key={i} label={f.label} checked={!!form[f.key]} onChange={(v) => set(f.key, v)} />
              ) : null
            )}
          </div>
        </div>
        <div className="space-y-3">
          {preamble.right?.map((f, i) => {
            if (f.kind === 'inputPair') {
              return (
                <div key={i} className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold whitespace-nowrap">{f.label}</span>
                  <Input value={form[f.key1] || ''} onChange={(e) => set(f.key1, e.target.value)} className="h-9 w-24 bg-card" />
                  {f.suffix1 && <span className="text-muted-foreground">{f.suffix1}</span>}
                  <Input value={form[f.key2] || ''} onChange={(e) => set(f.key2, e.target.value)} className="h-9 w-24 bg-card" />
                  {f.suffix2 && <span className="text-muted-foreground">{f.suffix2}</span>}
                </div>
              );
            }
            if (f.kind === 'input') {
              return (
                <div key={i} className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold whitespace-nowrap">{f.label}</span>
                  <Input value={form[f.key] || ''} onChange={(e) => set(f.key, e.target.value)} className="h-9 w-28 bg-card" />
                  {f.suffix && <span className="text-muted-foreground">{f.suffix}</span>}
                </div>
              );
            }
            return null;
          })}
        </div>
      </div>
    )}
    {preamble.belowText && <div className="mt-3 text-muted-foreground">{preamble.belowText}</div>}
  </div>
);

const SimpleExamForm: React.FC<Props> = ({
  form, setForm, filteredCadets, studentSearch, setStudentSearch,
  showStudentDropdown, setShowStudentDropdown, selectStudent, set,
  grades, setGrade, traineeSignature, setTraineeSignature,
  headSignature, setHeadSignature, printRef, examiners, isV2,
}) => {
  const sectionsToRender = isV2 ? SECTIONS_SIMPLE_V2 : SECTIONS_SIMPLE;
  const [showFailOverlay, setShowFailOverlay] = useState(false);
  const triggerFail = () => {
    setShowFailOverlay(true);
    setTimeout(() => setShowFailOverlay(false), 2500);
  };

  return (
    <div ref={printRef} className="space-y-6 relative">
      {showFailOverlay && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="text-[140px] leading-none mb-4 animate-scale-in">😢</div>
          <div className="text-3xl md:text-4xl font-bold text-white text-center px-6">
            Houston, we have a problem
          </div>
        </div>
      )}
      {/* ── Header card ── */}
      <div className="bg-card rounded-2xl border border-border p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">№ документа</span>
            <Input
              value={form.docNumber || 'MF.FLT3-03-01'}
              onChange={(e) => set('docNumber', e.target.value)}
              className="h-9 w-44 bg-muted/30 font-bold text-sm"
            />
          </div>
          <h2 className="text-xl font-bold text-foreground">OPC/LPC — Упрощённая форма</h2>
        </div>

        <div className="flex flex-wrap gap-8 mb-6">
          <CheckRow label="OPERATOR'S PROFICIENCY CHECK" checked={!!form.operatorCheck} onChange={(v) => set('operatorCheck', v)} />
          <CheckRow label="LICENSE PROFICIENCY CHECK" checked={!!form.licenseCheck} onChange={(v) => set('licenseCheck', v)} />
        </div>

        <div className="grid grid-cols-3 gap-8 mb-8">
          <div>
            <p className="text-sm font-semibold text-muted-foreground mb-3">PROFICIENCY CHECK</p>
            {(isV2 ? PROF_CHECK_V2 : PROF_CHECK).map((item) => (
              <CheckRow key={item} label={item} checked={!!form.profCheck?.[item]} onChange={(v) => set('profCheck', { ...form.profCheck, [item]: v })} />
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground mb-3">INSTRUMENT RATING</p>
            {(isV2 ? INSTR_RATING_V2 : INSTR_RATING).map((item) => (
              <CheckRow key={item} label={item} checked={!!form.instrRating?.[item]} onChange={(v) => set('instrRating', { ...form.instrRating, [item]: v })} />
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground mb-3">{isV2 ? 'SPECIAL QUALIFICATIONS' : 'OTHER'}</p>
            {(isV2 ? OTHER_GROUP_V2 : OTHER_GROUP).map((item) => (
              <CheckRow key={item} label={item} checked={!!form.otherCheck?.[item]} onChange={(v) => set('otherCheck', { ...form.otherCheck, [item]: v })} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-5">
          <Field label="Trainee Name and Staff No.">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowStudentDropdown(!showStudentDropdown)}
                className="w-full text-left h-10 px-3 rounded-md border border-input bg-muted/30 text-sm text-foreground flex items-center justify-between"
              >
                <span className={form.traineeName ? '' : 'text-muted-foreground'}>{form.traineeName || 'Выберите ученика...'}</span>
                <span className="text-muted-foreground">▾</span>
              </button>
              {showStudentDropdown && (
                <div className="absolute left-0 right-0 top-11 z-50 bg-card border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  <input
                    autoFocus
                    placeholder="Поиск..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full px-3 py-2 text-sm border-b border-border bg-transparent outline-none"
                  />
                  {filteredCadets.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => selectStudent(u)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex justify-between"
                    >
                      <span>{u.fullName}</span>
                      <span className="text-muted-foreground text-xs">{u.employeeNumber}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Field>
          <Field label="Rank">
            <div className="flex gap-2">
              <RadioPill label="CPT" checked={!!form.rankCPT} onClick={() => { set('rankCPT', true); set('rankFO', false); }} />
              <RadioPill label="FO" checked={!!form.rankFO} onClick={() => { set('rankFO', true); set('rankCPT', false); }} />
            </div>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-5">
          <Field label="№ License and issue">
            <Input value={form.licenseNumber || ''} onChange={(e) => set('licenseNumber', e.target.value)} className="bg-muted/30" />
          </Field>
          <Field label="Date">
            <Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className="bg-muted/30" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-5">
          <Field label="Type / Variant of aircraft">
            <Input value={form.aircraftType || ''} onChange={(e) => set('aircraftType', e.target.value)} className="bg-muted/30" />
          </Field>
          <Field label="Hours">
            <Input value={form.totalHours || ''} onChange={(e) => set('totalHours', e.target.value)} className="bg-muted/30" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Field label="Operator">
            <Input value={form.operator || ''} onChange={(e) => set('operator', e.target.value)} className="bg-muted/30" />
          </Field>
          <Field label="FSTD operator">
            <Input value={form.fstdOperator || ''} onChange={(e) => set('fstdOperator', e.target.value)} className="bg-muted/30" />
          </Field>
        </div>

        <AttemptSection title="FIRST ATTEMPT ONLY" prefix="att1" form={form} setForm={setForm} set={set} onFail={triggerFail} examiners={examiners} isV2={isV2} />
        <AttemptSection title="SECOND ATTEMPT ONLY" prefix="att2" form={form} setForm={setForm} set={set} onFail={triggerFail} examiners={examiners} isV2={isV2} />
      </div>

      {/* ── Maneuvers ── */}
      <div className="bg-card rounded-2xl border border-border p-8 shadow-sm">
        <h2 className="text-xl font-bold text-foreground mb-6">Maneuvers / Procedures — TO BE COMPLETED BY EXAMINER</h2>

        {sectionsToRender.map((section) => (
          <div key={section.id} className="mb-8">
            <h3 className="text-base font-bold text-foreground mb-3">{section.title}</h3>
            {section.preamble && <SectionPreambleBlock preamble={section.preamble} form={form} set={set} />}

            <table className="w-full">
              <thead>
                <tr className="text-xs font-semibold text-muted-foreground border-b border-border">
                  <th className="text-left py-3 w-20">№</th>
                  <th className="text-left py-3">Описание</th>
                  <th className="text-left py-3 w-20">Repeat</th>
                  <th className="text-left py-3 w-28">Attempt 1</th>
                  <th className="text-left py-3 w-28">Attempt 2</th>
                </tr>
              </thead>
              <tbody>
                {section.items.map((item, idx) => {
                  if (item.kind === 'note') {
                    return (
                      <tr key={`note-${section.id}-${idx}`}>
                        <td colSpan={5} className="py-2 px-2 text-xs italic text-muted-foreground bg-muted/40 rounded whitespace-pre-line">
                          {item.text}
                        </td>
                      </tr>
                    );
                  }
                  if (item.kind === 'subnote') {
                    return (
                      <tr key={`sub-${section.id}-${idx}`} className="bg-muted/40">
                        <td className="py-2 px-2 text-sm font-semibold text-foreground/80">{item.code}</td>
                        <td colSpan={4} className="py-2 px-2 text-sm font-medium text-foreground/80">{item.text}</td>
                      </tr>
                    );
                  }
                  const g = grades[item.code] || { repeat: false, attempt1: '', attempt2: '' };
                  return (
                    <tr key={item.code}>
                      <td className="py-2 text-sm font-medium text-foreground align-top">{item.code}</td>
                      <td className="py-2 text-sm text-foreground pr-4 align-top">{item.text}</td>
                      <td className="py-2 align-top">
                        <Checkbox checked={g.repeat} onCheckedChange={(v) => setGrade(item.code, 'repeat', !!v)} />
                      </td>
                      <td className="py-2 align-top">
                        <select
                          value={g.attempt1}
                          onChange={(e) => setGrade(item.code, 'attempt1', e.target.value)}
                          className="w-20 h-8 px-2 rounded-md border border-border/40 bg-muted/10 text-sm text-muted-foreground hover:bg-muted/20 focus:bg-card focus:text-foreground transition-colors"
                        >
                          <option value=""></option>
                          <option value="EX">EX</option><option value="AS">AS</option><option value="S">S</option>
                          <option value="BS">BS</option><option value="UNS">UNS</option><option value="N/A">N/A</option>
                        </select>
                      </td>
                      <td className="py-2 align-top">
                        <select
                          value={g.attempt2}
                          onChange={(e) => setGrade(item.code, 'attempt2', e.target.value)}
                          className="w-20 h-8 px-2 rounded-md border border-border/40 bg-muted/10 text-sm text-muted-foreground hover:bg-muted/20 focus:bg-card focus:text-foreground transition-colors"
                        >
                          <option value=""></option>
                          <option value="EX">EX</option><option value="AS">AS</option><option value="S">S</option>
                          <option value="BS">BS</option><option value="UNS">UNS</option><option value="N/A">N/A</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {/* ── Additional Comments & Signatures ── */}
      <div className="bg-card rounded-2xl border border-border p-8 shadow-sm">
        <h2 className="text-xl font-bold text-foreground mb-6">Additional Comments & Signatures</h2>

        <Field label="Additional Comments" className="mb-6">
          <textarea
            className="w-full min-h-[160px] rounded-md border border-input bg-muted/30 p-3 text-sm resize-y"
            placeholder="Введите комментарии..."
            value={form.additionalComments || ''}
            onChange={(e) => set('additionalComments', e.target.value)}
          />
        </Field>

        {/* Trainee */}
        <div className="rounded-xl bg-muted/30 border border-border p-6 mb-6">
          <h3 className="text-base font-bold text-foreground mb-4">Trainee</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Field label="Name">
              <Input value={form.traineeName || ''} readOnly className="bg-card" />
            </Field>
            <Field label="Date">
              <Input type="date" value={form.date || ''} onChange={(e) => set('date', e.target.value)} className="bg-card" />
            </Field>
            <Field label="Signature">
              <SignaturePad label="" value={traineeSignature} onChange={setTraineeSignature} width={260} height={90} />
            </Field>
          </div>
          <div className="space-y-1">
            <CheckRow
              label="I confirm that I have been informed of the result of this training/check and agree with the assessment"
              checked={!!form.traineeAgree}
              onChange={(v) => { set('traineeAgree', v); if (v) set('traineeDisagree', false); }}
            />
            <CheckRow
              label="I confirm that I have been informed of the result of this training/check; however, I do not agree with the assessment"
              checked={!!form.traineeDisagree}
              onChange={(v) => { set('traineeDisagree', v); if (v) set('traineeAgree', false); }}
            />
          </div>
        </div>

        {/* Head of Training */}
        <div className="rounded-xl bg-muted/30 border border-border p-6">
          <h3 className="text-base font-bold text-foreground mb-4">Head of Training</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <Field label="Name">
              <Input value={form.headName || ''} onChange={(e) => set('headName', e.target.value)} placeholder="ФИО" className="bg-card" />
            </Field>
            <Field label="Date">
              <Input
                type="date"
                value={form.headDate || new Date().toISOString().split('T')[0]}
                onChange={(e) => set('headDate', e.target.value)}
                className="bg-card"
              />
            </Field>
            <Field label="Signature">
              <SignaturePad label="" value={headSignature} onChange={setHeadSignature} width={260} height={90} />
            </Field>
          </div>
          <div className="space-y-1">
            <CheckRow
              label="The pilot is authorized to proceed to the next phase of training in accordance with the approved training programme"
              checked={!!form.headAuthorized}
              onChange={(v) => { set('headAuthorized', v); if (v) set('headNotAuthorized', false); }}
            />
            <CheckRow
              label="The pilot is not authorized to proceed to the next phase of training (reason and/or remedial actions to be specified)"
              checked={!!form.headNotAuthorized}
              onChange={(v) => { set('headNotAuthorized', v); if (v) set('headAuthorized', false); }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimpleExamForm;
