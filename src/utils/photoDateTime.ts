const INDONESIAN_MONTHS: Record<string, number> = {
  jan: 1,
  januari: 1,
  feb: 2,
  februari: 2,
  mar: 3,
  maret: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  jul: 7,
  juli: 7,
  agu: 8,
  ags: 8,
  agustus: 8,
  aug: 8,
  sep: 9,
  sept: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  oct: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
  dec: 12,
};

export function getCurrentLocalDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalTimeInput(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export function formatDateInputToDisplay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeInputToDisplay(timeInput: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeInput.trim());
  if (!match) {
    return `${getCurrentLocalTimeInput()} WIB`;
  }
  const h = match[1].padStart(2, '0');
  const min = match[2];
  return `${h}:${min} WIB`;
}

export function parseDisplayDateToInput(displayDate?: string): string {
  if (!displayDate) return getCurrentLocalDateInput();
  const trimmed = displayDate.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    return `${slashMatch[3]}-${month}-${day}`;
  }

  const textMatch = /^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/.exec(trimmed);
  if (textMatch) {
    const day = Number(textMatch[1]);
    const monthNum = INDONESIAN_MONTHS[textMatch[2].toLowerCase()];
    const year = Number(textMatch[3]);
    if (monthNum && day >= 1 && day <= 31 && year >= 2000 && year <= 2100) {
      return `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return getCurrentLocalDateInput();
}

export function parseDisplayTimeToInput(displayTime?: string): string {
  if (!displayTime) return getCurrentLocalTimeInput();
  const match = /(\d{1,2})[:.](\d{2})/.exec(displayTime.trim());
  if (match) {
    const hour = Math.min(23, Math.max(0, Number(match[1])));
    const minute = Math.min(59, Math.max(0, Number(match[2])));
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
  return getCurrentLocalTimeInput();
}
