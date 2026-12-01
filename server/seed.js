const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');

dotenv.config();

async function seedAccounts() {
  await connectDB();

  try {
    const existingAdmin = await User.findOne({ email: 'admin@technova.com' });
    if (!existingAdmin) {
      const hashedAdminPassword = await bcrypt.hash('Admin@123', 10);
      await User.create({
        name: 'HR Administrator',
        email: 'admin@technova.com',
        password: hashedAdminPassword,
        role: 'admin',
        employeeId: 'EMP001',
        department: 'Human Resources',
        designation: 'HR Manager',
        joiningDate: new Date('2024-01-10'),
        basicSalary: 60000,
        hra: 20000,
        otherAllowance: 10000,
        isActive: true,
      });
      console.log('Seeded Admin account: admin@technova.com');
    } else {
      console.log('Admin account already exists. Skipping.');
    }

    const existingEmployee = await User.findOne({ email: 'rahul@technova.com' });
    if (!existingEmployee) {
      const hashedEmployeePassword = await bcrypt.hash('Rahul@123', 10);
      await User.create({
        name: 'Rahul Sharma',
        email: 'rahul@technova.com',
        password: hashedEmployeePassword,
        role: 'employee',
        employeeId: 'EMP002',
        department: 'Engineering',
        designation: 'Software Developer',
        joiningDate: new Date('2024-06-01'),
        basicSalary: 40000,
        hra: 12000,
        otherAllowance: 5000,
        isActive: true,
      });
      console.log('Seeded Sample Employee account: rahul@technova.com');
    } else {
      console.log('Sample Employee account already exists. Skipping.');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

seedAccounts();
