const cron = require('node-cron');
const PantryItem = require('../models/PantryItem');
const jsonDb = require('../utils/jsonDb');

const isFallback = () => process.env.USE_JSON_DB === 'true';

// Function to check expiring items and simulate email log
const checkExpiringItems = async () => {
  console.log('[Cron Job] Checking for items expiring within 2 days...');
  try {
    const today = new Date();
    const twoDaysLater = new Date();
    twoDaysLater.setDate(today.getDate() + 2);

    let expiringItems = [];

    if (isFallback()) {
      expiringItems = jsonDb.getAllItems().filter(item => {
        const itemDate = new Date(item.expirationDate);
        return itemDate <= twoDaysLater;
      });
    } else {
      expiringItems = await PantryItem.find({
        expirationDate: {
          $lte: twoDaysLater
        }
      });
    }

    if (expiringItems.length > 0) {
      console.log('\n======================================================');
      console.log('📬  SIMULATED EMAIL NOTIFICATION: EXPIRING PANTRY ITEMS');
      console.log('======================================================');
      console.log(`To: cottage.kitchen@fairyland.com`);
      console.log(`Subject: 🍄 Cozy Reminder: Some items in your pantry need love!`);
      console.log(`Date: ${new Date().toLocaleString()}`);
      console.log('------------------------------------------------------');
      console.log('Hello cozy chef,\n\nHere are the items in your kitchen shelves that are expiring soon:');
      
      expiringItems.forEach(item => {
        const daysLeft = Math.ceil((new Date(item.expirationDate) - today) / (1000 * 60 * 60 * 24));
        const status = daysLeft < 0 ? '❌ EXPIRED' : daysLeft === 0 ? '⚠️ Today!' : `⏳ in ${daysLeft} days`;
        console.log(`- 🫙  ${item.name} (${item.quantity} ${item.unit}) - Expiration: ${new Date(item.expirationDate).toDateString()} [${status}]`);
      });

      console.log('\nBe sure to check your recipes and whip up something magical!');
      console.log('Warmly,');
      console.log('Your Smart Pantry Sprite 🧚✨');
      console.log('======================================================\n');
    } else {
      console.log('[Cron Job] Checked. All pantry items are fresh and cozy!');
    }
  } catch (error) {
    console.error('Error checking expiring items in cron job:', error);
  }
};

const initCron = () => {
  cron.schedule('0 0 * * *', checkExpiringItems);
  console.log('🧚 Expiration Tracker Cron scheduled (runs daily at midnight).');
  
  // Run on startup to populate console with friendly reminder
  setTimeout(checkExpiringItems, 3000);
};

module.exports = {
  initCron,
  checkExpiringItems
};
