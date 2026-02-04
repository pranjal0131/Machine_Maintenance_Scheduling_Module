# Machine Maintenance Scheduling System (Node + React)

This project is an end-to-end **Machine Maintenance Scheduling Module** built using Node.js microservices and a React dashboard.

It helps manage maintenance operations by allowing users to:

- View machine status and details  
- Schedule maintenance tasks  
- Track upcoming and overdue tasks  
- Mark tasks as completed  
- Generate maintenance notifications

---

## Services

- **Machine Service** – Machine master data & status  
- **Maintenance Service** – Maintenance task scheduling and tracking  
- **Notification Service** – Alerts for upcoming/overdue maintenance  
- **Frontend (React)** – Dashboard UI

---

## Tech Stack

- Node.js + Express  
- React (Vite)  
- SQLite (default local database)  
- CSV-based demo seeding  

---

## Run Locally 

### Start Machine Service

cd services/machine_service
npm install
npm start


### Start Maintenance Service
cd services/maintenance_service
npm install
npm start

### Start Notification Service
cd services/notification_service
npm install
npm start

### Start Frontend
cd frontend
npm install
npm run dev



```

