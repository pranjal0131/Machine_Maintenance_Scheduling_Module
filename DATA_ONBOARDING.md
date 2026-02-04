# Data onboarding (CSV)

Purpose
- CSV files in `services/*/data` are **initial onboarding data only**. They are intended to simulate importing legacy factory data into the system during the first startup or when you've recreated an empty database.

How it works
- When `SEED=true` and the target DB tables are empty, each service will load its respective CSV and insert rows into the database. This is a one-time, idempotent process: repeated runs will not duplicate entries.

Files provided
- `services/machine_service/data/machines.csv` — machine master data. Schema: `name,location,status`.
- `services/maintenance_service/data/machine_tasks.csv` — maintenance tasks. Schema: `task_id,machine_name,task_type,priority,due_date,status,completed_at,remarks`. Note: `task_id` column in CSV is for source correlation only and is not stored or exposed by the system.

Important rules
- Machines are uniquely identified by `name` in CSV imports. During task import, `machine_name` is resolved by querying the Machine Service to obtain `machine_id`.
- The services will never read CSV files during normal runtime or per-request. After seeding, the database is the single source of truth.
- To import real factory CSVs, replace the sample CSV file(s) with your real files that follow the schemas above. No code changes required.

Operational notes
- Ensure `Machine Service` is available / seeded before the `Maintenance Service` runs its task import; tasks referencing unknown machines will be skipped and a warning is logged.
- If you want to re-run seeding on a fresh DB, delete the service's `database.sqlite` (or clean the DB) and start with `SEED=true`.

Security & Production
- Treat CSV files as onboarding artifacts. For production, replace the CSV-based onboarding with a secure data migration job or an ETL that validates and sanitizes upstream inputs.
