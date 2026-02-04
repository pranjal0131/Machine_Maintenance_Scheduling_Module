require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const CronJob = require('cron').CronJob;
const { sequelize, Notification } = require('./models');

const app = express();
app.use(cors());
app.use(express.json());

const MAINTENANCE_SERVICE_URL = process.env.MAINTENANCE_SERVICE_URL || 'http://localhost:4001';
const DAYS_BEFORE = parseInt(process.env.NOTIFY_DAYS_BEFORE || '3');

app.get('/notifications', async (req, res) => {
  const notifs = await Notification.findAll({ order: [['sent_at','DESC']] });
  res.json(notifs);
});

// Polling job: runs every 1 minute (for demo). In production use more appropriate schedule.
const job = new CronJob('*/1 * * * *', async () => {
  try {
    // upcoming
    const upcoming = await axios.get(`${MAINTENANCE_SERVICE_URL}/tasks/upcoming`, { params: { days: DAYS_BEFORE } });
    for (const t of upcoming.data) {
      const exists = await Notification.findOne({ where: { task_id: t.id, type: 'UPCOMING' } });
      if (!exists) {
        const message = `Maintenance upcoming for machine ${t.machine_id} on ${t.due_date}`;
        const n = await Notification.create({ task_id: t.id, type: 'UPCOMING', message, sent_at: new Date() });
        console.log('[NOTIFY][UPCOMING]', message);
      }
    }

    // overdue
    const overdue = await axios.get(`${MAINTENANCE_SERVICE_URL}/tasks/overdue`);
    for (const t of overdue.data) {
      const exists = await Notification.findOne({ where: { task_id: t.id, type: 'OVERDUE' } });
      if (!exists) {
        const message = `Maintenance OVERDUE for machine ${t.machine_id}, due ${t.due_date}`;
        const n = await Notification.create({ task_id: t.id, type: 'OVERDUE', message, sent_at: new Date() });
        console.log('[NOTIFY][OVERDUE]', message);
      }
    }
  } catch (e) {
    console.error('Notification job error', e.message);
  }
});

app.get('/', (req, res) => {
  res.json({
    service: 'Notification Service',
    endpoints: ['GET /notifications']
  });
});

const start = async () => {
  await sequelize.sync();
  job.start();
  const port = process.env.PORT || 4002;
  app.listen(port, () => console.log(`Notification Service on ${port}`));
};

start();
