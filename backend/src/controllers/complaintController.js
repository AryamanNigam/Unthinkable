const prisma = require('../db/prisma');
const { sendNotificationEmail } = require('../services/emailService');

// Helper to get overdue threshold in days from config
async function getOverdueThresholdDays() {
  const config = await prisma.systemConfig.findUnique({ where: { key: 'OVERDUE_DAYS_THRESHOLD' } });
  return config ? parseInt(config.value, 10) : 3;
}

// Helper to check if a complaint is overdue
function checkIsOverdue(complaint, thresholdDays) {
  if (complaint.status === 'Resolved') return false;
  const created = new Date(complaint.createdAt).getTime();
  const now = Date.now();
  const diffDays = (now - created) / (1000 * 60 * 60 * 24);
  return diffDays >= thresholdDays;
}

// Create a new complaint (Resident)
async function createComplaint(req, res) {
  try {
    const { title, category, description, priority } = req.body;

    if (!title || !category || !description) {
      return res.status(400).json({ error: 'Title, category, and description are required.' });
    }

    let photoUrl = null;
    if (req.file) {
      photoUrl = `/uploads/${req.file.filename}`;
    }

    const complaint = await prisma.complaint.create({
      data: {
        title,
        category,
        description,
        photoUrl,
        priority: priority || 'Medium',
        status: 'Open',
        residentId: req.user.id,
        historyLogs: {
          create: {
            status: 'Open',
            actorId: req.user.id,
            actorName: req.user.name,
            actorRole: req.user.role,
            note: 'Complaint submitted by resident'
          }
        }
      },
      include: {
        resident: { select: { id: true, name: true, email: true, flatNumber: true } },
        historyLogs: { orderBy: { timestamp: 'desc' } }
      }
    });

    res.status(201).json({ message: 'Complaint raised successfully', complaint });
  } catch (err) {
    console.error('Create complaint error:', err);
    res.status(500).json({ error: 'Failed to create complaint: ' + err.message });
  }
}

// Get complaints raised by the logged-in resident
async function getMyComplaints(req, res) {
  try {
    const complaints = await prisma.complaint.findMany({
      where: { residentId: req.user.id },
      include: {
        historyLogs: { orderBy: { timestamp: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const thresholdDays = await getOverdueThresholdDays();

    const result = complaints.map(c => ({
      ...c,
      isOverdue: checkIsOverdue(c, thresholdDays)
    }));

    res.json({ complaints: result });
  } catch (err) {
    console.error('Get my complaints error:', err);
    res.status(500).json({ error: err.message });
  }
}

// Get all complaints (Admin view with filtering and overdue sorting)
async function getAllComplaints(req, res) {
  try {
    const { category, status, search, overdueOnly } = req.query;

    const whereClause = {};
    if (category && category !== 'ALL') {
      whereClause.category = category;
    }
    if (status && status !== 'ALL') {
      whereClause.status = status;
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { resident: { name: { contains: search } } },
        { resident: { flatNumber: { contains: search } } }
      ];
    }

    const complaints = await prisma.complaint.findMany({
      where: whereClause,
      include: {
        resident: { select: { id: true, name: true, email: true, flatNumber: true } },
        historyLogs: { orderBy: { timestamp: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const thresholdDays = await getOverdueThresholdDays();

    let result = complaints.map(c => ({
      ...c,
      isOverdue: checkIsOverdue(c, thresholdDays)
    }));

    if (overdueOnly === 'true') {
      result = result.filter(c => c.isOverdue);
    }

    // Sort: Overdue items first, then high priority, then newest
    const priorityWeight = { High: 3, Medium: 2, Low: 1 };
    result.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      const prioDiff = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
      if (prioDiff !== 0) return prioDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    res.json({ complaints: result, overdueThresholdDays: thresholdDays });
  } catch (err) {
    console.error('Get all complaints error:', err);
    res.status(500).json({ error: err.message });
  }
}

// Update Priority (Admin)
async function updatePriority(req, res) {
  try {
    const { id } = req.params;
    const { priority } = req.body;

    if (!['Low', 'Medium', 'High'].includes(priority)) {
      return res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
    }

    const updated = await prisma.complaint.update({
      where: { id },
      data: { priority },
      include: {
        resident: { select: { id: true, name: true, email: true, flatNumber: true } },
        historyLogs: { orderBy: { timestamp: 'desc' } }
      }
    });

    res.json({ message: 'Priority updated successfully', complaint: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Update Status (Admin) - Records history log & triggers email
async function updateStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: { resident: true }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    // Record history log
    await prisma.statusHistory.create({
      data: {
        complaintId: id,
        status: status,
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: note || `Status changed from ${complaint.status} to ${status}`
      }
    });

    // Update complaint status
    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: { status },
      include: {
        resident: { select: { id: true, name: true, email: true, flatNumber: true } },
        historyLogs: { orderBy: { timestamp: 'desc' } }
      }
    });

    // Send email notification to resident
    const emailSubject = `[Complaint Status Update] Complaint "${complaint.title}" is now ${status}`;
    const emailBody = `Dear ${complaint.resident.name} (Flat ${complaint.resident.flatNumber}),\n\n` +
      `Your complaint status has been updated.\n\n` +
      `Title: ${complaint.title}\n` +
      `Category: ${complaint.category}\n` +
      `New Status: ${status}\n` +
      `Updated By: ${req.user.name} (${req.user.role})\n` +
      `Notes: ${note || 'No notes provided'}\n\n` +
      `You can log into the portal anytime to view full status history details.`;

    await sendNotificationEmail({
      to: complaint.resident.email,
      subject: emailSubject,
      body: emailBody,
      type: 'STATUS_CHANGE'
    });

    res.json({ message: 'Complaint status updated and resident notified', complaint: updatedComplaint });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ error: err.message });
  }
}

// Get single complaint with full details
async function getComplaintById(req, res) {
  try {
    const { id } = req.params;

    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        resident: { select: { id: true, name: true, email: true, flatNumber: true } },
        historyLogs: { orderBy: { timestamp: 'desc' } }
      }
    });

    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found' });
    }

    const thresholdDays = await getOverdueThresholdDays();
    const isOverdue = checkIsOverdue(complaint, thresholdDays);

    res.json({ complaint: { ...complaint, isOverdue } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createComplaint,
  getMyComplaints,
  getAllComplaints,
  updatePriority,
  updateStatus,
  getComplaintById
};
