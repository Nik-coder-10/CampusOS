import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalJsonStore } from "./local-store.ts";

let root: string;
let store: LocalJsonStore;

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "campusos-auth-store-"));
  store = new LocalJsonStore(root);
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("auth persistence", () => {
  it("registers, verifies and finds users by id or email", async () => {
    const user = await store.createUser({
      email: "student@example.edu",
      name: "Student",
      passwordHash: "argon2id$test",
    });
    assert.equal((await store.getUserByEmail("student@example.edu"))?.id, user.id);
    assert.equal((await store.getUserById(user.id))?.email, "student@example.edu");
    await store.markEmailVerified(user.id, "2026-12-09T10:00:00.000Z");
    assert.ok((await store.getUserById(user.id))?.emailVerifiedAt);
  });

  it("consumes email and reset tokens only once", async () => {
    const user = (await store.getUserByEmail("student@example.edu"))!;
    await store.createEmailToken({
      userId: user.id,
      tokenHash: "email-hash",
      expiresAt: "2030-01-01T00:00:00.000Z",
    });
    assert.ok(await store.consumeEmailToken("email-hash", "2026-12-09T10:00:00.000Z"));
    assert.equal(await store.consumeEmailToken("email-hash", "2026-12-09T10:01:00.000Z"), null);

    await store.createResetToken({
      userId: user.id,
      tokenHash: "reset-hash",
      expiresAt: "2026-12-08T00:00:00.000Z",
    });
    assert.equal(await store.consumeResetToken("reset-hash", "2026-12-09T10:00:00.000Z"), null);
  });

  it("issues, revokes and expires sessions", async () => {
    const user = (await store.getUserByEmail("student@example.edu"))!;
    const session = await store.createSession({
      userId: user.id,
      tokenHash: "session-hash-1",
      expiresAt: "2030-01-01T00:00:00.000Z",
    });
    assert.equal((await store.getSessionByTokenHash("session-hash-1"))?.id, session.id);
    await store.revokeSession(session.id, "2026-12-09T10:00:00.000Z");
    assert.ok((await store.getSessionByTokenHash("session-hash-1"))?.revokedAt);

    await store.createSession({
      userId: user.id,
      tokenHash: "session-hash-2",
      expiresAt: "2030-01-01T00:00:00.000Z",
    });
    await store.revokeAllSessions(user.id, "2026-12-09T10:00:00.000Z");
    assert.ok((await store.getSessionByTokenHash("session-hash-2"))?.revokedAt);
  });

  it("tracks lockout and Web Push ownership", async () => {
    const user = (await store.getUserByEmail("student@example.edu"))!;
    await store.recordFailedLogin(user.id, "2026-12-09T10:00:00.000Z", "2026-12-09T10:15:00.000Z");
    assert.equal((await store.getUserById(user.id))?.failedLoginAttempts, 1);
    await store.clearLoginFailures(user.id);
    assert.equal((await store.getUserById(user.id))?.lockedUntil, null);

    const subscription = await store.addPushSubscription({
      userId: user.id,
      endpoint: "https://push.example/abc",
      p256dh: "p",
      auth: "a",
    });
    assert.equal((await store.listPushSubscriptions(user.id)).length, 1);
    assert.equal(await store.revokePushSubscription("other-user", subscription.endpoint, "2026-12-09T10:00:00.000Z"), false);
    assert.equal(await store.revokePushSubscription(user.id, subscription.endpoint, "2026-12-09T10:00:00.000Z"), true);
    assert.equal((await store.listPushSubscriptions(user.id)).length, 0);

    await store.recordPushDelivery({ userId: user.id, status: "sent", reminderId: "r1" });
    assert.equal((await store.listPushDeliveries(user.id)).length, 1);
    assert.equal((await store.listPushDeliveries("other-user")).length, 0);
  });
});
