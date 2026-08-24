const prisma = require('../db/prisma');

// Get system config
async function getConfig(req, res) {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'OVERDUE_DAYS_THRESHOLD' } });
    res.json({
      overdueThresholdDays: config ? parseInt(config.value, 10) : 3
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Update overdue threshold
async function updateOverdueThreshold(req, res) {
  try {
    const { days } = req.body;
    const numDays = parseInt(days, 10);
    if (isNaN(numDays) || numDays < 1) {
      return res.status(400).json({ error: 'Overdue threshold must be a positive integer number of days.' });
    }

    const updated = await prisma.systemConfig.upsert({
      where: { key: 'OVERDUE_DAYS_THRESHOLD' },
      update: { value: numDays.toString() },
      create: { key: 'OVERDUE_DAYS_THRESHOLD', value: numDays.toString() }
    });

    res.json({ message: 'Overdue threshold updated successfully', overdueThresholdDays: numDays });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Get Email Logs (Outbox)
async function getEmailLogs(req, res) {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { sentAt: 'desc' },
      take: 50
    });
    res.json({ emailLogs: logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getConfig,
  updateOverdueThreshold,
  getEmailLogs
};
