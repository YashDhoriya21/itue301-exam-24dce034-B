require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Aarav Mehta',
        specialization: 'Cardiology',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Priya Nair',
        specialization: 'Dermatology',
        consultationFee: 600,
        isAvailable: true,
      },
      {
        name: 'Dr. Rohan Desai',
        specialization: 'Orthopedics',
        consultationFee: 750,
        isAvailable: true,
      },
      {
        name: 'Dr. Kavita Shah',
        specialization: 'Pediatrics',
        consultationFee: 450,
        isAvailable: false,
      },
    ]);
    console.log(`Seeded ${doctors.length} doctors (1 unavailable).`);

    const doctorEmail = 'doctor@medislot.com';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Seeded doctor login account: doctor@medislot.com / Doctor@123');
    } else {
      console.log('Doctor login account already exists.');
    }

    const patientEmail = 'patient@medislot.com';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Yash Patel',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456780',
        role: 'patient',
      });
      console.log('Seeded patient login account: patient@medislot.com / Patient@123');
    } else {
      console.log('Patient login account already exists.');
    }

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedData();
