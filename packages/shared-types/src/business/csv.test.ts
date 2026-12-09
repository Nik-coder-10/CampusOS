import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ATTENDANCE_CSV_TEMPLATE, parseAttendanceCsv, parseCsv } from "./csv.ts";

describe("CSV import", () => {
  it("parses quoted cells, escaped quotes and CRLF", () => {
    const rows = parseCsv('a,"b,c","say ""hi"""\r\n1,2,3\r\n');
    assert.deepEqual(rows, [
      ["a", "b,c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });

  it("imports valid attendance rows with an imported source", () => {
    const csv = `${ATTENDANCE_CSV_TEMPLATE}CSE302,DBMS,2026-12-02,late\n`;
    const result = parseAttendanceCsv(csv);
    assert.equal(result.rowCount, 2);
    assert.deepEqual(result.errors, []);
    assert.equal(result.records.length, 2);
    assert.equal(result.records[0]?.status, "present");
    assert.equal(result.records[1]?.status, "late");
    assert.equal(result.records[1]?.source, "imported");
  });

  it("rejects bad dates, unknown statuses and missing columns", () => {
    const badRows = parseAttendanceCsv(
      "subjectCode,subjectName,date,status\nCSE301,DS,12/01/2026,present\nCSE301,DS,2026-12-02,unknown\n,DS,2026-12-03,present\n",
    );
    assert.equal(badRows.records.length, 0);
    assert.equal(badRows.errors.length, 3);
    assert.match(badRows.errors[0]?.reason ?? "", /Invalid date/);
    assert.match(badRows.errors[1]?.reason ?? "", /Invalid status/);
    assert.match(badRows.errors[2]?.reason ?? "", /required/);

    const missing = parseAttendanceCsv("title,date\nA,2026-12-01\n");
    assert.match(missing.errors[0]?.reason ?? "", /Missing columns/);
  });
});
