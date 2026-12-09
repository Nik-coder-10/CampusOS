const SENSITIVE_KEY_PATTERN =
  /(password|passwd|pwd|token|secret|cookie|authorization|otp|captcha|credential|private_?key|api_?key)/i;

/** Recursively removes values stored under sensitive-looking keys. */
export function redactSensitive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[REDACTED]" : redactSensitive(nested);
    }
    return result;
  }
  return value;
}

export interface AuditEventInput {
  action: string;
  actorId: string | null;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}

export interface AuditEvent {
  id: string;
  action: string;
  actorId: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

/**
 * Builds a log-safe audit record. Persistence belongs to a background worker;
 * in milestone 1 events are emitted to stdout only (see /api/files/validate).
 */
export function createAuditEvent(
  input: AuditEventInput,
  now: Date = new Date(),
): AuditEvent {
  return {
    id: crypto.randomUUID(),
    action: input.action,
    actorId: input.actorId,
    targetType: input.targetType ?? null,
    targetId: input.targetId ?? null,
    metadata: (redactSensitive(input.metadata ?? {}) as Record<string, unknown>),
    createdAt: now.toISOString(),
  };
}
