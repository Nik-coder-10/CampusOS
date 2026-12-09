# Reminder worker

Server-side reminder processing with Redis + BullMQ. Jobs:

- `dispatch-due` — every 30 seconds; sends due in-app reminders and records deliveries.
- `sync-reminders` — rebuilds one student's reminder plan from assignments and preferences.

The worker is disabled unless `WORKER_ENABLED=true` and `REDIS_URL` is set. Without Redis,
due reminders are evaluated server-side when API routes are called; this is a documented
development fallback, not a browser timer.

Run:

```bash
npm run dev -w @campusos/worker
```
