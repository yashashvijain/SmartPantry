const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const PantryItem = require('../models/PantryItem');
const User = require('../models/User');

dotenv.config({ path: path.join(__dirname, '../.env') });

const sampleItems = [
  {
    name: 'Wild Chanterelle Mushrooms',
    category: 'Fruits & Vegetables',
    quantity: 3,
    unit: 'pcs',
    expirationDate: new Date(Date.now() + 1.5 * 24 * 60 * 60 * 1000), // Expiring in 1.5 days (triggers warning)
  },
  {
    name: 'Fresh Garden Strawberries',
    category: 'Fruits & Vegetables',
    quantity: 1,
    unit: 'cups',
    expirationDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Expiring in 1 day (triggers warning)
  },
  {
    name: 'Organic Whole Milk',
    category: 'Dairy & Eggs',
    quantity: 1,
    unit: 'ml', // or pcs/bottles
    expirationDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Already expired (triggers expired)
  },
  {
    name: 'Unbleached Flour',
    category: 'Pantry Staples',
    quantity: 5,
    unit: 'cups',
    expirationDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // Expiring in 60 days
  },
  {
    name: 'Sweet Meadow Butter',
    category: 'Dairy & Eggs',
    quantity: 250,
    unit: 'g',
    expirationDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // Expiring in 15 days
  },
  {
    name: 'Heirloom Gala Apples',
    category: 'Fruits & Vegetables',
    quantity: 6,
    unit: 'pcs',
    expirationDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // Expiring in 5 days
  }
];

// Usage: npm run seed -- <email or phone of an existing account>
const seedDB = async () => {
  const emailOrPhone = process.argv[2];
  if (!emailOrPhone) {
    console.error('Usage: npm run seed -- <email or phone of an existing account>');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for seeding...');
    
    const user = await User.findOne({ emailOrPhone });
    if (!user) {
      console.error('No account found with that email or phone.');
      process.exit(1);
    }
    const userId = String(user._id);

    // Clear this user's existing items
    await PantryItem.deleteMany({ userId });
    console.log('Cleared existing pantry items.');

    // Insert new
    await PantryItem.insertMany(sampleItems.map(item => ({ ...item, userId })));
    console.log('Seeded database with cozy cottage items! 🌾🍄');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDB();
