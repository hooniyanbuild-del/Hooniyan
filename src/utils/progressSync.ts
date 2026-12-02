import { Milestone, PaymentTerm } from '../types/project';

/**
 * Calculate total weighted project progress (%) from all milestones.
 * Uses 2-decimal precision matching 2-decimal RAB item weights (total 100.00%).
 */
export function calculateTotalProgress(milestones: Milestone[]): number {
  const sum = milestones.reduce(
    (acc, m) => acc + (Number(m.weight) || 0) * ((Number(m.progressPercent) || 0) / 100),
    0
  );
  return Math.max(0, Math.min(100, Number(sum.toFixed(2))));
}

/**
 * Calculate a single milestone's percentage contribution to the overall project.
 */
export function calculateMilestoneContribution(weight: number, progressPercent: number): number {
  return Number((((Number(weight) || 0) * (Number(progressPercent) || 0)) / 100).toFixed(2));
}

export interface SpkMonthBucket {
  month: 1 | 2 | 3 | 4;
  label: string;
  period: string;
}

/**
 * Group a milestone into its SPK contract month (Bulan 1 - Bulan 4).
 */
export function getSpkMonthBucket(m: Milestone): SpkMonthBucket {
  const target = m.targetEndDate || m.startDate || '';
  if (target && target <= '2026-12-06') {
    return {
      month: 1,
      label: 'Bulan 1 SPK',
      period: '7 Nov – 6 Des 2026',
    };
  }
  if (target && target <= '2027-01-06') {
    return {
      month: 2,
      label: 'Bulan 2 SPK',
      period: '7 Des 2026 – 6 Jan 2027',
    };
  }
  if (target && target <= '2027-02-06') {
    return {
      month: 3,
      label: 'Bulan 3 SPK',
      period: '7 Jan – 6 Feb 2027',
    };
  }
  return {
    month: 4,
    label: 'Bulan 4 SPK',
    period: '7 Feb – 7 Mar 2027',
  };
}

/**
 * Check whether an SPK payment term's work weight target has been reached.
 * Handles RAB rounding where items 1..10 sum to 55.63% vs SPK rounded 56%,
 * and items 1..16 sum to 99.72% vs SPK 99%.
 */
export function isPaymentTermTargetReached(
  term: PaymentTerm,
  currentProgress: number,
  milestones: Milestone[]
): boolean {
  if (term.targetBobot <= 0) return false;
  if (term.targetBobot === 56) {
    const firstTen = milestones.slice(0, 10);
    const firstTenDone =
      firstTen.length >= 10 && firstTen.every((m) => Number(m.progressPercent) >= 100);
    return currentProgress >= 55.63 || firstTenDone;
  }
  if (term.targetBobot === 99) {
    const firstSixteen = milestones.slice(0, 16);
    const firstSixteenDone =
      firstSixteen.length >= 16 && firstSixteen.every((m) => Number(m.progressPercent) >= 100);
    return currentProgress >= 99 || firstSixteenDone;
  }
  return currentProgress >= term.targetBobot;
}

/**
 * Returns effective threshold percentage needed for a given SPK payment term.
 */
export function getEffectiveTermThreshold(term: PaymentTerm): number {
  if (term.targetBobot === 56) return 55.63;
  return term.targetBobot;
}

function parseIsoDateUtc(dateStr: string): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  return Number.isNaN(ms) ? null : ms;
}

function formatUtcIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Get the calendar start and end dates (YYYY-MM-DD) for a given contract week number.
 */
export function getWeekDateRange(
  projectStartDate: string,
  weekNumber: number
): { startDate: string; endDate: string } {
  const startMs = parseIsoDateUtc(projectStartDate);
  if (startMs === null || weekNumber < 1) {
    return { startDate: '[belum diisi]', endDate: '[belum diisi]' };
  }
  const dayMs = 24 * 60 * 60 * 1000;
  const weekStartMs = startMs + (weekNumber - 1) * 7 * dayMs;
  const weekEndMs = weekStartMs + 6 * dayMs;
  return {
    startDate: formatUtcIsoDate(weekStartMs),
    endDate: formatUtcIsoDate(weekEndMs),
  };
}

/**
 * Compute scheduled cumulative target progress (%) at the end of `weekNumber`
 * directly from the contract milestone dates and weights.
 */
export function computeScheduledPlannedProgress(
  milestones: Milestone[],
  projectStartDate: string,
  weekNumber: number,
  totalWeeks: number
): number {
  const projectStartMs = parseIsoDateUtc(projectStartDate);
  const dayMs = 24 * 60 * 60 * 1000;

  if (projectStartMs === null || milestones.length === 0) {
    const safeTotal = Math.max(1, totalWeeks || 1);
    return Math.min(100, Number(((Math.min(weekNumber, safeTotal) / safeTotal) * 100).toFixed(2)));
  }

  const weekEndMs = projectStartMs + weekNumber * 7 * dayMs - dayMs;
  let validDatedMilestones = 0;

  const weightedPlan = milestones.reduce((acc, m) => {
    const mStart = parseIsoDateUtc(m.startDate);
    const mEnd = parseIsoDateUtc(m.targetEndDate);
    if (mStart === null || mEnd === null) return acc;

    validDatedMilestones += 1;
    if (weekEndMs < mStart) return acc;
    if (weekEndMs >= mEnd) return acc + m.weight;

    const totalDuration = Math.max(dayMs, mEnd - mStart + dayMs);
    const elapsed = Math.max(0, weekEndMs - mStart + dayMs);
    const fraction = Math.min(1, elapsed / totalDuration);
    return acc + m.weight * fraction;
  }, 0);

  if (validDatedMilestones === 0) {
    const safeTotal = Math.max(1, totalWeeks || 1);
    return Math.min(100, Number(((Math.min(weekNumber, safeTotal) / safeTotal) * 100).toFixed(2)));
  }

  return Math.max(0, Math.min(100, Number(weightedPlan.toFixed(2))));
}
