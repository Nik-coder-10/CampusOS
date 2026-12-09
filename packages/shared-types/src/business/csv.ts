import type { AttendanceRecord, AttendanceStatus } from "../domain.ts";

export interface CsvRowError {
  row: number;
  reason: string;
}

export interface AttendanceCsvResult {
  records: AttendanceRecord[];
  errors: CsvRowError[];
  rowCount: number;
}

const REQUIRED_HEADERS = ["subjectcode", "subjectname", "date", "status"] as const;

export const ATTENDANCE_CSV_TEMPLATE =
  "subjectCode,subjectName,date,status\nCSE301,Data Structures,2026-12-01,present\n";

function makeId(): string {
  const random = globalThis.crypto?.randomUUID?.();
  return random ? `import-${random}` : `import-${Date.now()}-${Math.random()}`;
}

/** Small RFC-4180-style parser: quoted fields, escaped quotes and CRLF/LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((cell) => cell.trim().length > 0));
}

function parseStatus(value: string): AttendanceStatus | null {
  const normalized = value.trim().toLowerCase();
  const allowed: readonly string[] = ["present", "absent", "late", "excused"];
  return allowed.includes(normalized) ? (normalized as AttendanceStatus) : null;
}

function parseDate(value: string): string | null {
  const date = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date
    ? null
    : date;
}

/** Validates an attendance CSV. Bad rows are reported, never silently coerced. */
export function parseAttendanceCsv(text: string): AttendanceCsvResult {
  const rows = parseCsv(text);
  const empty: AttendanceCsvResult = { records: [], errors: [], rowCount: 0 };
  if (rows.length === 0) {
    return { ...empty, errors: [{ row: 0, reason: "CSV is empty" }] };
  }

  const header = rows[0]!.map((cell) => cell.trim().toLowerCase().replace(/[\s_-]/g, ""));
  const missing = REQUIRED_HEADERS.filter((name) => !header.includes(name));
  if (missing.length > 0) {
    return {
      ...empty,
      errors: [{ row: 1, reason: `Missing columns: ${missing.join(", ")}` }],
    };
  }

  const indexOf = (name: (typeof REQUIRED_HEADERS)[number]) => header.indexOf(name);
  const records: AttendanceRecord[] = [];
  const errors: CsvRowError[] = [];

  for (let rowNumber = 1; rowNumber < rows.length; rowNumber += 1) {
    const cells = rows[rowNumber]!;
    const subjectCode = cells[indexOf("subjectcode")]?.trim() ?? "";
    const subjectName = cells[indexOf("subjectname")]?.trim() ?? "";
    const rawDate = cells[indexOf("date")] ?? "";
    const rawStatus = cells[indexOf("status")] ?? "";
    const date = parseDate(rawDate);
    const status = parseStatus(rawStatus);

    if (!subjectCode || !subjectName) {
      errors.push({ row: rowNumber + 1, reason: "Subject code and name are required" });
      continue;
    }
    if (!date) {
      errors.push({ row: rowNumber + 1, reason: `Invalid date '${rawDate.trim()}' (use YYYY-MM-DD)` });
      continue;
    }
    if (!status) {
      errors.push({ row: rowNumber + 1, reason: `Invalid status '${rawStatus.trim()}'` });
      continue;
    }

    records.push({ id: makeId(), subjectCode, subjectName, date, status, source: "imported" });
  }

  return { records, errors, rowCount: rows.length - 1 };
}
