const prisma = require('../db/prisma');
const { sendNotificationEmail } = require('../services/emailService');

// Create Notice (Admin)
async function createNotice(req, res) {
  try {
    const { title, content, isImportant } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    const notice = await prisma.notice.create({
      data: {
        title,
        content,
        isImportant: Boolean(isImportant),
        createdById: req.user.id
      },
      include: {
        createdBy: { select: { name: true } }
      }
    });

    // If marked as Important, send email notification to all registered residents
    if (notice.isImportant) {
      const residents = await prisma.user.findMany({
        where: { role: 'RESIDENT' },
        select: { email: true, name: true }
      });

      for (const resident of residents) {
        await sendNotificationEmail({
          to: resident.email,
          subject: `[IMPORTANT SOCIETY NOTICE] ${title}`,
          body: `Dear ${resident.name},\n\nAn important notice has been posted on the Apartment Society Notice Board:\n\nTitle: ${title}\n\n${content}\n\nPosted by: Admin ${req.user.name}\nDate: ${new Date(notice.createdAt).toLocaleString()}\n\nPlease visit the society portal for more information.`,
          type: 'IMPORTANT_NOTICE'
        });
      }
    }

    res.status(201).json({ message: 'Notice posted successfully', notice });
  } catch (err) {
    console.error('Create notice error:', err);
    res.status(500).json({ error: 'Failed to post notice: ' + err.message });
  }
}

// Get all notices (Pinned/Important first, then by date)
async function getNotices(req, res) {
  try {
    const notices = await prisma.notice.findMany({
      include: {
        createdBy: { select: { name: true, role: true } }
      },
      orderBy: [
        { isImportant: 'desc' },
        { createdAt: 'desc' }
      ]
    });

    res.json({ notices });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Delete notice (Admin)
async function deleteNotice(req, res) {
  try {
    const { id } = req.params;
    await prisma.notice.delete({ where: { id } });
    res.json({ message: 'Notice deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createNotice,
  getNotices,
  deleteNotice
};
