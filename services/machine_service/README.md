# Machine Service

APIs:
- GET /machines
- POST /machines
- GET /machines/:id  (returns lastMaintenance and nextMaintenance via Maintenance Service)

Startup:
- Expects Postgres DB specified in env vars. It syncs models on start.

CSV-based seeding (initial data):
- The service will seed initial machine master data from `services/machine_service/data/machines.csv` when the database is empty and `SEED=true` is set.
- CSV schema: `name,location,status` (machines are uniquely identified by `name`).
- This is a one-time, idempotent onboarding step: the DB becomes the single source of truth after seeding.
- To import real factory data, replace the CSV file with your dataset; do not rely on CSV files at runtime or in APIs.
