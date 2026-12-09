const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = 'admin@gmail.com';
    const password = 'admin';

    let user = await User.findOne({ email });
    if (user) {
      console.log(`User already exists: ${email}. Updating password to '${password}'.`);
      user.password = password;
      await user.save();
      console.log(`Updated admin password for: ${email}`);
      await mongoose.disconnect();
      return;
    }

    user = new User({
      name: 'Admin User',
      email,
      password,
      role: 'admin',
    });

    await user.save();
    console.log(`Created admin user: ${email}`);
    await mongoose.disconnect();
  } catch (err) {
    console.error('Error creating admin user:', err);
    process.exit(1);
  }
};

createAdmin();
