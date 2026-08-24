const prisma = require('../db/prisma');

async function getDashboardStats(req, res) {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { key: 'OVERDUE_DAYS_THRESHOLD' } });
    const thresholdDays = config ? parseInt(config.value, 10) : 3;

    const complaints = await prisma.complaint.findMany();

    // Total count
    const totalComplaints = complaints.length;

    // Status breakdown
    const byStatus = {
      Open: 0,
      'In Progress': 0,
      Resolved: 0
    };

    // Category breakdown
    const byCategory = {};

    let overdueCount = 0;
    const now = Date.now();

    complaints.forEach(c => {
      // By status
      if (byStatus[c.status] !== undefined) {
        byStatus[c.status]++;
      } else {
        byStatus[c.status] = 1;
      }

      // By category
      if (byCategory[c.category]) {
        byCategory[c.category]++;
      } else {
        byCategory[c.category] = 1;
      }

      // Overdue check
      if (c.status !== 'Resolved') {
        const created = new Date(c.createdAt).getTime();
        const diffDays = (now - created) / (1000 * 60 * 60 * 24);
        if (diffDays >= thresholdDays) {
          overdueCount++;
        }
      }
    });

    res.json({
      totalComplaints,
      byStatus,
      byCategory,
      overdueCount,
      overdueThresholdDays: thresholdDays
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getDashboardStats
};
