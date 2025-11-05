require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');
const Lead = require('./src/models/Lead');
const Client = require('./src/models/Client');
const Project = require('./src/models/Project');

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding');

    // Check if data already exists
    const existingAdmin = await User.findOne({ role: 'Admin' });
    if (existingAdmin) {
      console.log('Database already seeded');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create admin user
    const adminUser = new User({
      username: 'admin',
      password: hashedPassword,
      email: 'admin@example.com',
      role: 'Admin',
    });

    await adminUser.save();
    console.log('Default admin user created:');
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('Email: admin@example.com');
    console.log('Role: Admin');

    // Create sample staff user
    const staffPassword = await bcrypt.hash('staff123', 10);
    const staffUser = new User({
      username: 'staff',
      password: staffPassword,
      email: 'staff@example.com',
      role: 'Staff',
    });
    await staffUser.save();
    console.log('Sample staff user created:');
    console.log('Username: staff');
    console.log('Password: staff123');
    console.log('Email: staff@example.com');
    console.log('Role: Staff');

    // Create sample client user
    const clientPassword = await bcrypt.hash('client123', 10);
    const clientUser = new User({
      username: 'client',
      password: clientPassword,
      email: 'client@example.com',
      role: 'Client',
    });
    await clientUser.save();
    console.log('Sample client user created:');
    console.log('Username: client');
    console.log('Password: client123');
    console.log('Email: client@example.com');
    console.log('Role: Client');

    // Create sample leads
    const lead1 = new Lead({
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      stage: 'New',
      notes: 'Interested in web development services',
      assignedStaff: staffUser._id,
    });
    await lead1.save();

    const lead2 = new Lead({
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      phone: '+0987654321',
      stage: 'Contacted',
      notes: 'Followed up via email, interested in mobile app',
      assignedStaff: staffUser._id,
    });
    await lead2.save();

    console.log('Sample leads created');

    // Create sample clients
    const client1 = new Client({
      name: 'Acme Corporation',
      email: 'contact@acme.com',
      phone: '+1122334455',
      company: 'Acme Corp',
      address: '123 Business St, City, State 12345',
      assignedStaff: staffUser._id,
      convertedFromLead: lead1._id,
    });
    await client1.save();

    const client2 = new Client({
      name: 'Tech Solutions Inc',
      email: 'info@techsolutions.com',
      phone: '+5566778899',
      company: 'Tech Solutions',
      address: '456 Tech Ave, Tech City, State 67890',
      assignedStaff: staffUser._id,
    });
    await client2.save();

    console.log('Sample clients created');

    // Create sample projects
    const project1 = new Project({
      title: 'Website Redesign',
      description: 'Complete redesign of company website with modern UI/UX',
      client: client1._id,
      assignedStaff: [staffUser._id],
      status: 'In Progress',
      priority: 'High',
      deadline: new Date('2024-12-31'),
      progress: 45,
      budget: 15000,
    });
    await project1.save();

    const project2 = new Project({
      title: 'Mobile App Development',
      description: 'Native iOS and Android app for customer management',
      client: client2._id,
      assignedStaff: [staffUser._id],
      status: 'Planning',
      priority: 'Medium',
      deadline: new Date('2025-03-15'),
      progress: 10,
      budget: 25000,
    });
    await project2.save();

    console.log('Sample projects created');

    console.log('Database seeded successfully!');

  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
}

seedDatabase();
