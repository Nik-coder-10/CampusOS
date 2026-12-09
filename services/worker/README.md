# Worker (scaffold)

Intended home for Redis + BullMQ jobs: attendance/notices synchronization,
deadline reminders, and encrypted storage of submission metadata.

**Milestone 1 status:** no jobs are registered. The entrypoint only reports its
state. Adding a fake sync job would misrepresent ERP data, so it is deliberately
absent. See [`docs/roadmap.md`](../../docs/roadmap.md) for preconditions.
