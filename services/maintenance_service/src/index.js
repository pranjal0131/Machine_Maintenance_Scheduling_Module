require('dotenv').config({ path: '../../.env' });

const express = require('express');
const cors = require('cors');
const { sequelize, MaintenanceTask } = require('./models');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const MACHINE_SERVICE_URL = process.env.MACHINE_SERVICE_URL || 'http://localhost:4000';

// Schedule a new maintenance task
app.post('/tasks', async (req, res) => {
  const { machine_id, task_type, priority, due_date, remarks } = req.body;

  // validate machine exists
  try {
    const m = await axios.get(`${MACHINE_SERVICE_URL}/machines/${machine_id}`);
    if (!m.data || !m.data.machine) return res.status(400).json({ message: 'Invalid machine' });
  } catch (e) {
    return res.status(400).json({ message: 'Invalid machine or machine service unreachable' });
  }

  const task = await MaintenanceTask.create({ machine_id, task_type, priority, due_date, remarks });
  res.status(201).json(task);
});

// Query tasks with optional filters
app.get('/tasks', async (req, res) => {
  const { machine_id, status, limit } = req.query;
  const where = {};
  if (machine_id) where.machine_id = machine_id;
  if (status) where.status = status;
  const tasks = await MaintenanceTask.findAll({ where, order: [['due_date','ASC']], limit: limit ? parseInt(limit) : undefined });
  res.json(tasks);
});

// Upcoming tasks (next N days)
app.get('/tasks/upcoming', async (req, res) => {
  const days = parseInt(req.query.days || '7');
  const machine_id = req.query.machine_id;
  const now = new Date();
  const until = new Date();
  until.setDate(now.getDate() + days);
  const where = {
    due_date: { [require('sequelize').Op.between]: [now.toISOString().slice(0,10), until.toISOString().slice(0,10)] },
  };
  if (machine_id) where.machine_id = machine_id;
  where.status = { [require('sequelize').Op.ne]: 'COMPLETED' };
  const tasks = await MaintenanceTask.findAll({ where, order: [['due_date','ASC']] });
  res.json(tasks);
});

// Overdue tasks
app.get('/tasks/overdue', async (req, res) => {
  const machine_id = req.query.machine_id;
  const now = new Date().toISOString().slice(0,10);
  const where = {
    due_date: { [require('sequelize').Op.lt]: now },
    status: { [require('sequelize').Op.ne]: 'COMPLETED' }
  };
  if (machine_id) where.machine_id = machine_id;
  const tasks = await MaintenanceTask.findAll({ where, order: [['due_date','ASC']] });
  res.json(tasks);
});

// Mark task completed
app.post('/tasks/:id/complete', async (req, res) => {
  const { id } = req.params;
  const task = await MaintenanceTask.findByPk(id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  task.status = 'COMPLETED';
  task.completed_at = new Date();
  await task.save();

  // Optionally update machine status back to ACTIVE
  try {
    await axios.patch(`${MACHINE_SERVICE_URL}/machines/${task.machine_id}`, { status: 'ACTIVE' });
  } catch (e) {
    console.warn('Failed to update machine status:', e.message);
  }

  res.json(task);
});

// CSV-based seed (idempotent): loads services/maintenance_service/data/machine_tasks.csv when tasks table is empty
const seed = async () => {
  const c = await MaintenanceTask.count();
  if (c === 0) {
    const csvFile = path.join(__dirname, '..', 'data', 'machine_tasks.csv');
    try {
      const content = fs.readFileSync(csvFile, 'utf8');
      const lines = content.split(/\r?\n/).filter(Boolean);
      if (lines.length <= 1) { console.warn('No tasks found in CSV'); return }
      const headers = lines[0].split(',').map(h => h.trim());

      // fetch machines to map names -> ids
      let machines = [];
      try {
        const resp = await axios.get(`${MACHINE_SERVICE_URL}/machines`);
        machines = resp.data || [];
      } catch (err) {
        console.warn('Could not fetch machines from Machine Service during seeding:', err.message);
      }
      const nameToId = {};
      machines.forEach(m => { if (m && m.name) nameToId[m.name] = m.id });

      let inserted = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const row = {};
        headers.forEach((h, idx) => row[h] = cols[idx] || null);
        if (!row.machine_name || !row.task_type || !row.due_date) continue;
        const machineId = nameToId[row.machine_name];
        if (!machineId) { console.warn(`Skipping task for unknown machine: ${row.machine_name}`); continue }

        // idempotency: avoid inserting duplicate tasks (match by machine_id+task_type+due_date)
        const exists = await MaintenanceTask.findOne({ where: { machine_id: machineId, task_type: row.task_type, due_date: row.due_date } });
        if (exists) continue;

        const createObj = {
          machine_id: machineId,
          task_type: row.task_type,
          priority: row.priority || 'LOW',
          due_date: row.due_date,
          status: row.status || 'SCHEDULED',
          remarks: row.remarks || null,
          completed_at: row.completed_at || null,
        };
        await MaintenanceTask.create(createObj);
        inserted++;
      }

      console.log(`Seeded ${inserted} maintenance tasks from CSV`);
    } catch (e) {
      console.error('Failed to seed maintenance tasks from CSV', e.message);
    }
  }
};

app.get('/', (req, res) => {
  res.json({
    service: 'Maintenance Service',
    endpoints: ['GET /tasks', 'GET /tasks/upcoming', 'GET /tasks/overdue', 'POST /tasks', 'POST /tasks/:id/complete']
  });
});

const start = async () => {
  await sequelize.sync();
  if (process.env.SEED === 'true') await seed();
  const port = process.env.PORT || 4001;
  app.listen(port, () => console.log(`Maintenance Service on ${port}`));
};

start();
