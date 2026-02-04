# Database Schema

Machines table (machine_db.machines):
- id (UUID PK)
- name
- location
- status (ACTIVE, UNDER_MAINTENANCE, DOWN)
- created_at
- updated_at

Maintenance Tasks table (maintenance_db.maintenance_tasks):
- id (UUID PK)
- machine_id (UUID FK to machines.id)  -- referential integrity is enforced at application level since services are separate
- task_type
- priority (LOW, MEDIUM, HIGH)
- due_date (date)
- status (SCHEDULED, IN_PROGRESS, COMPLETED)
- completed_at
- remarks
- created_at
- updated_at

Notifications table (notification_db.notifications):
- id (UUID PK)
- task_id (UUID FK to maintenance_tasks.id)
- type (UPCOMING, OVERDUE)
- message
- sent_at
