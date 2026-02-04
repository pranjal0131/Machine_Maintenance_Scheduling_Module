# API Documentation

## Machine Service (port 4000)
- GET /machines
- POST /machines { name, location, status }
- GET /machines/:id  => { machine, lastMaintenance, nextMaintenance }
- PATCH /machines/:id { name?, location?, status? }

## Maintenance Service (port 4001)
- POST /tasks { machine_id, task_type, priority, due_date, remarks }
- GET /tasks?machine_id=&status=&limit=
- GET /tasks/upcoming?days=7&machine_id=
- GET /tasks/overdue?machine_id=
- POST /tasks/:id/complete

## Notification Service (port 4002)
- GET /notifications

Business logic:
- Overdue: due_date < current_date AND status != COMPLETED
- Upcoming: due_date within next N days (configurable via NOTIFY_DAYS_BEFORE)

Use proper HTTP status codes for errors and validation failures.
