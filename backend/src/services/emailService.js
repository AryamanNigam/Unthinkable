const nodemailer = require('nodemailer');
const prisma = require('../db/prisma');

// Setup transporter using environment variables or fallback test transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'demo@ethereal.email',
    pass: process.env.SMTP_PASS || 'demopass',
  },
  tls: {
    rejectUnauthorized: false
  }
});

/**
 * Send an email notification and log it into EmailLog table.
 */
async function sendNotificationEmail({ to, subject, body, type }) {
  try {
    // Save to EmailLog table for UI inspection
    const emailRecord = await prisma.emailLog.create({
      data: {
        recipient: to,
        subject,
        body,
        type,
      }
    });

    // Send email using nodemailer (catch error gracefully so app flow isn't blocked if SMTP fails)
    try {
      await transporter.sendMail({
        from: '"Society Care" <notifications@societycare.com>',
        to,
        subject,
        text: body,
        html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b; background: #f8fafc; border-radius: 8px;">
                 <h2 style="color: #2563eb;">Society Care Notification</h2>
                 <p style="font-size: 15px; line-height: 1.5;">${body.replace(/\n/g, '<br/>')}</p>
                 <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;"/>
                 <small style="color: #64748b;">This is an automated update from your Apartment Society Maintenance System.</small>
               </div>`
      });
      console.log(`[EMAIL SERVICE] Email sent successfully to ${to} (${type})`);
    } catch (mailErr) {
      console.warn(`[EMAIL SERVICE WARNING] SMTP send skipped/failed for ${to}, but saved to Email Outbox log: ${mailErr.message}`);
    }

    return emailRecord;
  } catch (err) {
    console.error(`[EMAIL SERVICE ERROR] Failed to record email:`, err);
  }
}

module.exports = {
  sendNotificationEmail
};
