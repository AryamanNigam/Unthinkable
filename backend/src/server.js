const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { authenticateToken, requireAdmin } = require('./middleware/auth');
const upload = require('./middleware/upload');

const authController = require('./controllers/authController');
const complaintController = require('./controllers/complaintController');
const noticeController = require('./controllers/noticeController');
const dashboardController = require('./controllers/dashboardController');
const configController = require('./controllers/configController');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static directory for photo uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Apartment Maintenance API is running', timestamp: new Date() });
});

// AUTH ROUTES
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/me', authenticateToken, authController.getMe);

// COMPLAINT ROUTES
app.post('/api/complaints', authenticateToken, upload.single('photo'), complaintController.createComplaint);
app.get('/api/complaints/my', authenticateToken, complaintController.getMyComplaints);
app.get('/api/complaints/all', authenticateToken, requireAdmin, complaintController.getAllComplaints);
app.get('/api/complaints/:id', authenticateToken, complaintController.getComplaintById);
app.put('/api/complaints/:id/priority', authenticateToken, requireAdmin, complaintController.updatePriority);
app.put('/api/complaints/:id/status', authenticateToken, requireAdmin, complaintController.updateStatus);

// NOTICE BOARD ROUTES
app.get('/api/notices', authenticateToken, noticeController.getNotices);
app.post('/api/notices', authenticateToken, requireAdmin, noticeController.createNotice);
app.delete('/api/notices/:id', authenticateToken, requireAdmin, noticeController.deleteNotice);

// DASHBOARD ROUTES (Admin)
app.get('/api/dashboard/stats', authenticateToken, requireAdmin, dashboardController.getDashboardStats);

// CONFIG & EMAIL LOG ROUTES (Admin)
app.get('/api/config', authenticateToken, configController.getConfig);
app.post('/api/config/overdue', authenticateToken, requireAdmin, configController.updateOverdueThreshold);
app.get('/api/config/email-logs', authenticateToken, requireAdmin, configController.getEmailLogs);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Apartment Society Maintenance Server listening on port ${PORT}`);
});
