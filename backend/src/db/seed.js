const prisma = require('./prisma');
const bcrypt = require('bcryptjs');

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create System Config
  await prisma.systemConfig.upsert({
    where: { key: 'OVERDUE_DAYS_THRESHOLD' },
    update: { value: '3' },
    create: { key: 'OVERDUE_DAYS_THRESHOLD', value: '3' }
  });

  // 2. Passwords
  const adminPassword = await bcrypt.hash('admin123', 10);
  const residentPassword = await bcrypt.hash('resident123', 10);

  // 3. Create Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@society.com' },
    update: {},
    create: {
      name: 'Society Admin (Rajesh Sharma)',
      email: 'admin@society.com',
      password: adminPassword,
      flatNumber: 'Admin Office - Block A',
      role: 'ADMIN'
    }
  });

  // 4. Create Residents
  const resident1 = await prisma.user.upsert({
    where: { email: 'resident@society.com' },
    update: {},
    create: {
      name: 'Aarav Mehta',
      email: 'resident@society.com',
      password: residentPassword,
      flatNumber: 'A-402',
      role: 'RESIDENT'
    }
  });

  const resident2 = await prisma.user.upsert({
    where: { email: 'priya@society.com' },
    update: {},
    create: {
      name: 'Priya Singh',
      email: 'priya@society.com',
      password: residentPassword,
      flatNumber: 'B-105',
      role: 'RESIDENT'
    }
  });

  console.log(`👤 Users seeded: Admin (${admin.email}), Resident 1 (${resident1.email}), Resident 2 (${resident2.email})`);

  // 5. Create Notices
  await prisma.notice.createMany({
    data: [
      {
        title: 'Elevator Maintenance Scheduled - Block B',
        content: 'Please be advised that Elevator 2 in Block B will undergo routine servicing on Thursday from 10:00 AM to 2:00 PM. Please use Elevator 1.',
        isImportant: true,
        createdById: admin.id,
        createdAt: new Date(Date.now() - 3600000 * 5)
      },
      {
        title: 'Annual Society General Body Meeting (AGM)',
        content: 'The AGM for all residents will take place in the Community Center hall on Sunday at 5:00 PM. High tea will be served.',
        isImportant: true,
        createdById: admin.id,
        createdAt: new Date(Date.now() - 3600000 * 24)
      },
      {
        title: 'Clubhouse Pool Cleaning Completed',
        content: 'The swimming pool cleaning and water chlorination treatment has been completed. The pool is open for regular hours.',
        isImportant: false,
        createdById: admin.id,
        createdAt: new Date(Date.now() - 3600000 * 48)
      }
    ]
  });

  // 6. Create Complaints with History
  // Complaint 1: Overdue Plumbing Issue
  const fourDaysAgo = new Date(Date.now() - 3600000 * 96);
  const complaint1 = await prisma.complaint.create({
    data: {
      title: 'Major Water Leakage from Ceiling Pipe in Washroom',
      category: 'Plumbing',
      description: 'Water is continuously dripping from the main supply line pipe above the washroom ceiling tile. Urgent fix needed as water is pooling on floor.',
      priority: 'High',
      status: 'In Progress',
      residentId: resident1.id,
      createdAt: fourDaysAgo,
      updatedAt: new Date(Date.now() - 3600000 * 24),
      historyLogs: {
        create: [
          {
            status: 'Open',
            actorId: resident1.id,
            actorName: resident1.name,
            actorRole: resident1.role,
            note: 'Complaint submitted by resident with photos.',
            timestamp: fourDaysAgo
          },
          {
            status: 'In Progress',
            actorId: admin.id,
            actorName: admin.name,
            actorRole: admin.role,
            note: 'Assigned plumber (Ramesh). Spare parts ordered.',
            timestamp: new Date(Date.now() - 3600000 * 48)
          }
        ]
      }
    }
  });

  // Complaint 2: Open Electrical Issue (Overdue)
  const fiveDaysAgo = new Date(Date.now() - 3600000 * 120);
  await prisma.complaint.create({
    data: {
      title: 'Corridor Light Fixture Sparking on Floor 4',
      category: 'Electrical',
      description: 'The light fixture near Flat A-402 sparks whenever switched on and flickers continuously. High fire hazard risk.',
      priority: 'High',
      status: 'Open',
      residentId: resident1.id,
      createdAt: fiveDaysAgo,
      updatedAt: fiveDaysAgo,
      historyLogs: {
        create: [
          {
            status: 'Open',
            actorId: resident1.id,
            actorName: resident1.name,
            actorRole: resident1.role,
            note: 'Complaint raised by resident.',
            timestamp: fiveDaysAgo
          }
        ]
      }
    }
  });

  // Complaint 3: Resolved Security Issue
  const twoDaysAgo = new Date(Date.now() - 3600000 * 48);
  await prisma.complaint.create({
    data: {
      title: 'Basement Visitor Parking Access Card Reader Failure',
      category: 'Security',
      description: 'Visitor barrier gate sensor is failing to scan RFID cards properly, causing queue at gate 2.',
      priority: 'Medium',
      status: 'Resolved',
      residentId: resident2.id,
      createdAt: twoDaysAgo,
      updatedAt: new Date(Date.now() - 3600000 * 6),
      historyLogs: {
        create: [
          {
            status: 'Open',
            actorId: resident2.id,
            actorName: resident2.name,
            actorRole: resident2.role,
            note: 'Complaint logged by Priya.',
            timestamp: twoDaysAgo
          },
          {
            status: 'In Progress',
            actorId: admin.id,
            actorName: admin.name,
            actorRole: admin.role,
            note: 'Technician inspecting optical RFID sensor.',
            timestamp: new Date(Date.now() - 3600000 * 24)
          },
          {
            status: 'Resolved',
            actorId: admin.id,
            actorName: admin.name,
            actorRole: admin.role,
            note: 'Replaced RFID reader power adapter and recalibrated lens. Tested OK.',
            timestamp: new Date(Date.now() - 3600000 * 6)
          }
        ]
      }
    }
  });

  console.log('✅ Database successfully seeded with sample users, complaints, status logs, and notices!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
