require('dotenv').config({ path: '../../.env' });

const express = require('express');
const cors = require('cors');
const { sequelize, Machine } = require('./models');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const MAINTENANCE_SERVICE_URL = process.env.MAINTENANCE_SERVICE_URL || 'http://localhost:4001';

// List machines
app.get('/machines', async (req, res) => {
  const machines = await Machine.findAll();
  res.json(machines);
});

// Create machine (for testing)
app.post('/machines', async (req, res) => {
  const { name, location, status } = req.body;
  const m = await Machine.create({ name, location, status });
  res.status(201).json(m);
});

// Machine details enriched with maintenance summary
app.get('/machines/:id', async (req, res) => {
  const { id } = req.params;
  const machine = await Machine.findByPk(id);
  if (!machine) return res.status(404).json({ message: 'Machine not found' });

  try {
    // last completed maintenance
    const lastResp = await axios.get(`${MAINTENANCE_SERVICE_URL}/tasks`, { params: { machine_id: id, status: 'COMPLETED', limit: 1 } });
    const lastMaintenance = lastResp.data && lastResp.data.length ? lastResp.data[0] : null;

    // next upcoming
    const nextResp = await axios.get(`${MAINTENANCE_SERVICE_URL}/tasks/upcoming`, { params: { machine_id: id, days: 365 } });
    const next = nextResp.data && nextResp.data.length ? nextResp.data[0] : null;

    res.json({ machine, lastMaintenance, nextMaintenance: next });
  } catch (err) {
    console.error('Error enriching machine:', err.message);
    res.json({ machine, lastMaintenance: null, nextMaintenance: null });
  }
});

// Update machine (partial)
app.patch('/machines/:id', async (req, res) => {
  const { id } = req.params;
  const machine = await Machine.findByPk(id);
  if (!machine) return res.status(404).json({ message: 'Machine not found' });
  const { name, location, status } = req.body;
  if (name !== undefined) machine.name = name;
  if (location !== undefined) machine.location = location;
  if (status !== undefined) machine.status = status;
  await machine.save();
  res.json(machine);
});

// CSV-based seed (idempotent): loads services/machine_service/data/machines.csv when DB is empty
const seed = async () => {
  const count = await Machine.count();
  if (count === 0) {
    const csvFile = path.join(__dirname, '..', 'data', 'machines.csv');
    try {
      const content = fs.readFileSync(csvFile, 'utf8');
      const lines = content.split(/\r?\n/).filter(Boolean);
      if (lines.length <= 1) { console.warn('No machines found in CSV'); return }
      const headers = lines[0].split(',').map(h => h.trim());
      let inserted = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const row = {};
        headers.forEach((h, idx) => row[h] = cols[idx] || null);
        if (!row.name) continue;
        await Machine.findOrCreate({ where: { name: row.name }, defaults: { location: row.location, status: row.status || 'ACTIVE' } });
        inserted++;
      }
      console.log(`Seeded ${inserted} machines from CSV`);
    } catch (e) {
      console.error('Failed to seed machines from CSV', e.message);
    }
  }
};

app.get('/', (req, res) => {
  res.json({
    service: 'Machine Service',
    endpoints: ['GET /machines', 'GET /machines/:id', 'POST /machines', 'PATCH /machines/:id']
  });
});

const start = async () => {
  await sequelize.sync();
  if (process.env.SEED === 'true') await seed();
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`Machine Service listening on ${port}`));
};

start();
