import { Milestone } from '../types/project';

export interface SpkMonthMeta {
  month: 1 | 2 | 3 | 4;
  title: string;
  periodLabel: string;
  scopeSummary: string;
  targetCumulativePercent: number;
}

export const SPK_MONTHS: SpkMonthMeta[] = [
  {
    month: 1,
    title: 'Bulan 1',
    periodLabel: '7 Nov – 6 Des 2026',
    scopeSummary: 'Persiapan, pondasi, sloof, kolom, dan pasang dinding hingga ring balok',
    targetCumulativePercent: 36.9,
  },
  {
    month: 2,
    title: 'Bulan 2',
    periodLabel: '7 Des 2026 – 6 Jan 2027',
    scopeSummary: 'Atap, plesteran & acian, serta instalasi plumbing & elektrikal',
    targetCumulativePercent: 64.9,
  },
  {
    month: 3,
    title: 'Bulan 3',
    periodLabel: '7 Jan – 6 Feb 2027',
    scopeSummary: 'Kusen/pintu/jendela, plafond, lantai & keramik, hingga pengecatan',
    targetCumulativePercent: 99.7,
  },
  {
    month: 4,
    title: 'Bulan 4',
    periodLabel: '7 Feb – 7 Mar 2027',
    scopeSummary: 'Finishing akhir, pekerjaan lain-lain, perapihan & persiapan serah terima',
    targetCumulativePercent: 100,
  },
];

export interface RabSubItem {
  id: string;
  label: string;
}

export interface RabInputTemplate {
  milestoneId: string;
  spkMonth: 1 | 2 | 3 | 4;
  terminGroup: 1 | 2 | 3; // 1: Progres I (56%), 2: Progres II (99%), 3: Retensi (100%)
  inputType: 'counter' | 'checklist';
  unitLabel?: string;
  totalUnits?: number;
  subItems?: RabSubItem[];
}

export const RAB_INPUT_TEMPLATES: Record<string, RabInputTemplate> = {
  'rab-1': {
    milestoneId: 'rab-1',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r1-1', label: 'Pembersihan & perataan area kerja' },
      { id: 'r1-2', label: 'Pemasangan bouplank & patok ukur' },
      { id: 'r1-3', label: 'Persiapan air, listrik kerja & gudang' },
    ],
  },
  'rab-2': {
    milestoneId: 'rab-2',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r2-1', label: 'Galian tanah pondasi footplat & menerus' },
      { id: 'r2-2', label: 'Urugan pasir bawah pondasi & lantai' },
      { id: 'r2-3', label: 'Urugan tanah kembali & elevasi lantai' },
    ],
  },
  'rab-3': {
    milestoneId: 'rab-3',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'counter',
    unitLabel: 'titik',
    totalUnits: 16,
  },
  'rab-4': {
    milestoneId: 'rab-4',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r4-1', label: 'Perakitan & pembesian sloof' },
      { id: 'r4-2', label: 'Pemasangan bekisting sloof' },
      { id: 'r4-3', label: 'Pengecoran sloof selesai merata' },
      { id: 'r4-4', label: 'Bongkar bekisting & cek kerataan' },
    ],
  },
  'rab-5': {
    milestoneId: 'rab-5',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r5-1', label: 'Pembesian kolom struktur utama' },
      { id: 'r5-2', label: 'Pemasangan bekisting kolom' },
      { id: 'r5-3', label: 'Pengecoran kolom struktur' },
      { id: 'r5-4', label: 'Bongkar bekisting & curing beton' },
    ],
  },
  'rab-6': {
    milestoneId: 'rab-6',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r6-1', label: 'Pasang dinding hebel tahap awal (±1–2m)' },
      { id: 'r6-2', label: 'Pasang dinding hebel hingga batas ring balok' },
      { id: 'r6-3', label: 'Selesaikan sekat dalam, KM & fasad' },
    ],
  },
  'rab-7': {
    milestoneId: 'rab-7',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r7-1', label: 'Pembesian ring balok RB 15/20' },
      { id: 'r7-2', label: 'Pemasangan bekisting ring balok' },
      { id: 'r7-3', label: 'Pengecoran ring balok keliling' },
    ],
  },
  'rab-8': {
    milestoneId: 'rab-8',
    spkMonth: 1,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r8-1', label: 'Bekisting & pembesian dak area toren' },
      { id: 'r8-2', label: 'Pengecoran & pelapisan kedap air dak toren' },
    ],
  },
  'rab-9': {
    milestoneId: 'rab-9',
    spkMonth: 2,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r9-1', label: 'Pemasangan rangka baja ringan atap utama' },
      { id: 'r9-2', label: 'Pemasangan rangka atap area carport' },
      { id: 'r9-3', label: 'Pemasangan penutup atap genteng UPVC & nok' },
    ],
  },
  'rab-10': {
    milestoneId: 'rab-10',
    spkMonth: 2,
    terminGroup: 1,
    inputType: 'checklist',
    subItems: [
      { id: 'r10-1', label: 'Plesteran dinding bagian dalam' },
      { id: 'r10-2', label: 'Plesteran dinding bagian luar & fasad' },
      { id: 'r10-3', label: 'Acian halus seluruh dinding siap cat' },
    ],
  },
  'rab-11': {
    milestoneId: 'rab-11',
    spkMonth: 2,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r11-1', label: 'Galian & pemasangan septic tank + resapan' },
      { id: 'r11-2', label: 'Instalasi pipa air bersih & air kotor' },
      { id: 'r11-3', label: 'Pemasangan toren air, kran & sanitasi KM' },
    ],
  },
  'rab-12': {
    milestoneId: 'rab-12',
    spkMonth: 2,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r12-1', label: 'Tanam pipa konduit & penarikan jalur kabel' },
      { id: 'r12-2', label: 'Pasang box MCB, saklar & stop kontak' },
      { id: 'r12-3', label: 'Pasang titik lampu downlight & tes nyala' },
    ],
  },
  'rab-13': {
    milestoneId: 'rab-13',
    spkMonth: 3,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r13-1', label: 'Pemasangan kusen aluminium 3"' },
      { id: 'r13-2', label: 'Pemasangan daun pintu utama, kamar & KM' },
      { id: 'r13-3', label: 'Pemasangan jendela, kaca & kunci/handle' },
    ],
  },
  'rab-14': {
    milestoneId: 'rab-14',
    spkMonth: 3,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r14-1', label: 'Pemasangan rangka hollow 2x4 plafond' },
      { id: 'r14-2', label: 'Pemasangan papan gypsum plafond' },
      { id: 'r14-3', label: 'Compon sambungan & lis plafond rapi' },
    ],
  },
  'rab-15': {
    milestoneId: 'rab-15',
    spkMonth: 3,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r15-1', label: 'Pemasangan granit lantai 60x60 ruang utama' },
      { id: 'r15-2', label: 'Pemasangan keramik lantai & dinding KM/WC' },
      { id: 'r15-3', label: 'Pengisian nat & pembersihan lantai' },
    ],
  },
  'rab-16': {
    milestoneId: 'rab-16',
    spkMonth: 3,
    terminGroup: 2,
    inputType: 'checklist',
    subItems: [
      { id: 'r16-1', label: 'Plamir & cat dasar alkali dinding' },
      { id: 'r16-2', label: 'Pengecatan interior (2 lapis)' },
      { id: 'r16-3', label: 'Pengecatan eksterior tahan cuaca (2 lapis)' },
    ],
  },
  'rab-17': {
    milestoneId: 'rab-17',
    spkMonth: 4,
    terminGroup: 3,
    inputType: 'checklist',
    subItems: [
      { id: 'r17-1', label: 'Pemasangan aksesoris dapur & kelengkapan akhir' },
      { id: 'r17-2', label: 'Perapihan bekas cat, kebersihan & cek serah terima' },
    ],
  },
};

export const CONDITION_PRESETS: { label: string; percent: number }[] = [
  { label: 'Belum', percent: 0 },
  { label: 'Baru Jalan', percent: 25 },
  { label: 'Setengah', percent: 50 },
  { label: 'Hampir Beres', percent: 75 },
  { label: 'Selesai', percent: 100 },
];

export function getRabTemplateForMilestone(m: Milestone): RabInputTemplate | undefined {
  return RAB_INPUT_TEMPLATES[m.id];
}

export function getSpkMonthForMilestone(m: Milestone): 1 | 2 | 3 | 4 {
  if (m.spkMonth && m.spkMonth >= 1 && m.spkMonth <= 4) {
    return m.spkMonth as 1 | 2 | 3 | 4;
  }
  const tmpl = RAB_INPUT_TEMPLATES[m.id];
  if (tmpl) return tmpl.spkMonth;
  if (m.startDate) {
    if (m.startDate < '2026-12-07') return 1;
    if (m.startDate < '2027-01-07') return 2;
    if (m.startDate < '2027-02-07') return 3;
    return 4;
  }
  return 1;
}
