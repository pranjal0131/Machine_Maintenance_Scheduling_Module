# Maintenance Service

APIs:
- POST /tasks                (schedule new task)
- GET /tasks                 (list/filter tasks)
- GET /tasks/upcoming        (tasks due within next N days)
- GET /tasks/overdue         (overdue tasks)
- POST /tasks/:id/complete   (mark task completed)

Business rules implemented:
- Upcoming: due_date within next N days and status != COMPLETED
- Overdue: due_date < current date and status != COMPLETED

Startup: syncs DB and validates machine existence via Machine Service when scheduling.

CSV-based seeding (initial tasks):
- The service will seed initial maintenance tasks from `services/maintenance_service/data/machine_tasks.csv` when the tasks table is empty and `SEED=true`.
- CSV schema (example): `task_id,machine_name,task_type,priority,due_date,status,completed_at,remarks`.
- `machine_name` is resolved to `machine_id` by querying the Machine Service during seeding; CSVs reference names only.
- Note: Machine Service should be seeded/available first. If machines cannot be resolved during seeding, the corresponding tasks will be skipped and a warning will be logged.
- Seeding is idempotent and will skip duplicates (matching by `machine_id` + `task_type` + `due_date`).
- After seeding, the database is the single source of truth; APIs/UI never read CSV files directly.
