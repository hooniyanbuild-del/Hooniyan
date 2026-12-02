import exifr from 'exifr';

export interface ExtractedPhotoDateTime {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  source: 'exif' | 'filename' | 'file';
}

const MAX_EXIF_SCAN_BYTES = 2 * 1024 * 1024;

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatLocalTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}

function parseExifDateValue(raw: unknown): { date: string; time: string } | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const year = raw.getFullYear();
    if (year < 2000 || year > 2100) return null;
    return {
      date: formatLocalDate(raw),
      time: formatLocalTime(raw),
    };
  }

  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\0/g, '').trim();
  const match = /^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(cleaned);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (!isValidCalendarDate(year, month, day) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  return {
    date: `${match[1]}-${match[2]}-${match[3]}`,
    time: `${match[4]}:${match[5]}`,
  };
}

function extractDateTimeFromFilename(
  fileName: string,
  fallbackLastModified?: number
): { date: string; time: string } | null {
  const fallbackTime =
    fallbackLastModified && Number.isFinite(fallbackLastModified)
      ? formatLocalTime(new Date(fallbackLastModified))
      : formatLocalTime(new Date());

  // Pattern 1: "WhatsApp Image 2026-11-18 at 10.22.30 PM.jpeg", "2026-11-18_10-22-30", etc.
  const separatedMatch =
    /(?:^|[^0-9])(20\d{2})[-_.](\d{2})[-_.](\d{2})(?:[\s_-]+(?:at|pukul)?[\s_-]*(\d{1,2})[.:-](\d{2})(?:[.:-]\d{2})?(?:\s*(AM|PM))?)?/i.exec(
      fileName
    );
  if (separatedMatch) {
    const year = Number(separatedMatch[1]);
    const month = Number(separatedMatch[2]);
    const day = Number(separatedMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      let time = fallbackTime;
      if (separatedMatch[4] && separatedMatch[5]) {
        let hour = Number(separatedMatch[4]);
        const minute = Number(separatedMatch[5]);
        const ampm = separatedMatch[6]?.toUpperCase();
        if (ampm === 'PM' && hour < 12) hour += 12;
        if (ampm === 'AM' && hour === 12) hour = 0;
        if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
          time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        }
      }
      return {
        date: `${separatedMatch[1]}-${separatedMatch[2]}-${separatedMatch[3]}`,
        time,
      };
    }
  }

  // Pattern 2: "IMG-20261118-WA0005.jpg", "IMG_20261118_102230.jpg", "PXL_20261118_102230123.jpg"
  const compactMatch =
    /(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[_-]?([01]\d|2[0-3])([0-5]\d)(?:[0-5]\d)?)?(?:[^0-9]|$)/.exec(
      fileName
    );
  if (compactMatch) {
    const year = Number(compactMatch[1]);
    const month = Number(compactMatch[2]);
    const day = Number(compactMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      const time =
        compactMatch[4] && compactMatch[5]
          ? `${compactMatch[4]}:${compactMatch[5]}`
          : fallbackTime;
      return {
        date: `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`,
        time,
      };
    }
  }

  return null;
}

function readAscii(view: DataView, start: number, length: number): string {
  const end = Math.min(view.byteLength, start + length);
  let out = '';
  for (let i = start; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out;
}

function readTiffStringValue(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  littleEndian: boolean
): string | null {
  const type = view.getUint16(entryOffset + 2, littleEndian);
  const count = view.getUint32(entryOffset + 4, littleEndian);
  if (type !== 2 || count === 0 || count > 64) return null;

  if (count <= 4) {
    return readAscii(view, entryOffset + 8, count);
  }

  const valueOffset = view.getUint32(entryOffset + 8, littleEndian);
  const absOffset = tiffStart + valueOffset;
  if (absOffset < tiffStart || absOffset + count > view.byteLength) return null;
  return readAscii(view, absOffset, count);
}

function parseIfdDateTags(
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  littleEndian: boolean
): {
  dateTimeOriginal?: string;
  dateTimeDigitized?: string;
  modifyDate?: string;
  exifIfdOffset?: number;
} {
  const absIfd = tiffStart + ifdOffset;
  if (absIfd + 2 > view.byteLength) return {};

  const entryCount = view.getUint16(absIfd, littleEndian);
  if (entryCount > 500) return {};

  const result: {
    dateTimeOriginal?: string;
    dateTimeDigitized?: string;
    modifyDate?: string;
    exifIfdOffset?: number;
  } = {};

  for (let i = 0; i < entryCount; i++) {
    const entryOffset = absIfd + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    if (tag === 0x8769) {
      result.exifIfdOffset = view.getUint32(entryOffset + 8, littleEndian);
    } else if (tag === 0x9003) {
      result.dateTimeOriginal =
        readTiffStringValue(view, tiffStart, entryOffset, littleEndian) || undefined;
    } else if (tag === 0x9004) {
      result.dateTimeDigitized =
        readTiffStringValue(view, tiffStart, entryOffset, littleEndian) || undefined;
    } else if (tag === 0x0132) {
      result.modifyDate =
        readTiffStringValue(view, tiffStart, entryOffset, littleEndian) || undefined;
    }
  }

  return result;
}

function parseTiffBlock(view: DataView, tiffStart: number): { date: string; time: string } | null {
  if (tiffStart + 8 > view.byteLength) return null;

  const endianMarker = view.getUint16(tiffStart, false);
  let littleEndian: boolean;
  if (endianMarker === 0x4949) {
    littleEndian = true;
  } else if (endianMarker === 0x4d4d) {
    littleEndian = false;
  } else {
    return null;
  }

  if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) {
    return null;
  }

  const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian);
  const ifd0 = parseIfdDateTags(view, tiffStart, ifd0Offset, littleEndian);

  let exifIfd: ReturnType<typeof parseIfdDateTags> = {};
  if (typeof ifd0.exifIfdOffset === 'number') {
    exifIfd = parseIfdDateTags(view, tiffStart, ifd0.exifIfdOffset, littleEndian);
  }

  const candidates = [
    exifIfd.dateTimeOriginal,
    exifIfd.dateTimeDigitized,
    ifd0.dateTimeOriginal,
    ifd0.dateTimeDigitized,
    ifd0.modifyDate,
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const parsed = parseExifDateValue(raw);
    if (parsed) return parsed;
  }

  return null;
}

function scanForEmbeddedExif(view: DataView): { date: string; time: string } | null {
  for (let i = 0; i + 14 < view.byteLength; i++) {
    if (
      view.getUint8(i) === 0x45 &&
      view.getUint8(i + 1) === 0x78 &&
      view.getUint8(i + 2) === 0x69 &&
      view.getUint8(i + 3) === 0x66 &&
      view.getUint8(i + 4) === 0x00 &&
      view.getUint8(i + 5) === 0x00
    ) {
      const parsed = parseTiffBlock(view, i + 6);
      if (parsed) return parsed;
    }
  }
  return null;
}

export async function extractPhotoDateTime(file: File): Promise<ExtractedPhotoDateTime | null> {
  // 1. Primary: exifr (supports JPEG, HEIC, AVIF, PNG, WebP, TIFF + EXIF/XMP/IPTC)
  try {
    const metadata = await exifr.parse(file, {
      tiff: true,
      exif: true,
      xmp: true,
      iptc: true,
    });
    if (metadata && typeof metadata === 'object') {
      const candidates = [
        metadata.DateTimeOriginal,
        metadata.CreateDate,
        metadata.DateTimeDigitized,
        metadata.DateCreated,
        metadata.ModifyDate,
        metadata.DateTime,
      ];
      for (const candidate of candidates) {
        const parsed = parseExifDateValue(candidate);
        if (parsed) {
          return {
            date: parsed.date,
            time: parsed.time,
            source: 'exif',
          };
        }
      }
    }
  } catch {
    // Fall through to binary EXIF scanner
  }

  // 2. Fallback: raw binary TIFF/Exif header scan
  try {
    const sliceSize = Math.min(file.size, MAX_EXIF_SCAN_BYTES);
    const buffer = await file.slice(0, sliceSize).arrayBuffer();
    const view = new DataView(buffer);
    const scanned = scanForEmbeddedExif(view);
    if (scanned) {
      return {
        date: scanned.date,
        time: scanned.time,
        source: 'exif',
      };
    }
  } catch {
    // Fall through to filename & file timestamp
  }

  // 3. Fallback: parse date/time encoded in mobile/WhatsApp filenames
  const fromName = extractDateTimeFromFilename(file.name, file.lastModified);
  if (fromName) {
    return {
      date: fromName.date,
      time: fromName.time,
      source: 'filename',
    };
  }

  // 4. Final fallback: OS file modified timestamp
  if (file.lastModified && Number.isFinite(file.lastModified)) {
    const fileDate = new Date(file.lastModified);
    if (!Number.isNaN(fileDate.getTime())) {
      return {
        date: formatLocalDate(fileDate),
        time: formatLocalTime(fileDate),
        source: 'file',
      };
    }
  }

  return null;
}
