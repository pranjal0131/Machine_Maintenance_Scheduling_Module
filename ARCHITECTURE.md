# Architecture Overview

- Microservices: Machine Service, Maintenance Service, Notification Service, Frontend
- Each service is a small Express app communicating via REST
- Notification Service runs a scheduled job to query the Maintenance Service and generate notifications (console logs + DB entries)

Service responsibilities:
- Machine Service: machine master data, status, and enriched details (last & next maintenance)
- Maintenance Service: schedule tasks, query upcoming and overdue tasks, update tasks
- Notification Service: generate notifications for upcoming and overdue tasks (polling cron)
- Frontend: React single-page app to list machines, schedule tasks, show upcoming/overdue tasks
