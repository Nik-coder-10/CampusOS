import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JecrcMastersoftDemoConnector, resolveConnectorMode } from "./index.ts";
import { JECRC_INTEGRATION_READINESS } from "./integration-contracts.ts";

describe("ERP capability reporting", () => {
  const connector = new JecrcMastersoftDemoConnector();

  it("reports every live capability as unavailable", () => {
    const capabilities = connector.getCapabilities();
    const liveFlags = [
      capabilities.supportsAuthentication,
      capabilities.supportsAttendanceSync,
      capabilities.supportsNoticeSync,
      capabilities.supportsAssignmentSync,
      capabilities.supportsAssignmentSubmission,
      capabilities.supportsTimetableSync,
      capabilities.supportsExamSync,
    ];
    assert.deepEqual(liveFlags, [false, false, false, false, false, false, false]);
    assert.equal(connector.mode, "demo");
    assert.equal(JECRC_INTEGRATION_READINESS.authorized, false);
    assert.ok(JECRC_INTEGRATION_READINESS.requirements.length >= 6);
  });

  it("reads all demo-shaped capabilities without touching the ERP", () => {
    const capabilities = connector.getCapabilities();
    assert.equal(capabilities.attendance, true);
    assert.equal(capabilities.notices, true);
    assert.equal(capabilities.timetable, true);
    assert.equal(capabilities.examinations, true);
  });

  it("rejects live mode until authorization exists", () => {
    assert.equal(resolveConnectorMode("demo"), "demo");
    assert.throws(() => resolveConnectorMode("live"), /intentionally unavailable/);
  });
});
