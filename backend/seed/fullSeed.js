/**
 * Full Seed Script — populates Menu, Tables, and Halls for ALL restaurants
 * Run with: node --experimental-vm-modules backend/seed/fullSeed.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import Restaurant from '../models/Restaurant.js';
import Menu from '../models/Menu.js';
import Table from '../models/Table.js';
import Hall from '../models/Hall.js';

const MENU_TEMPLATES = [
  { name: 'Signature Biryani', description: 'Long-grain basmati rice cooked with aromatic spices and tender meat.', price: 350, category: 'main', isVeg: false, image: 'https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?w=500' },
  { name: 'Paneer Butter Masala', description: 'Cottage cheese cubes in a rich and creamy tomato-based gravy.', price: 280, category: 'main', isVeg: true, image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500' },
  { name: 'Crispy Spring Rolls', description: 'Thin pastry skins filled with sautéed vegetables and deep-fried.', price: 180, category: 'appetizer', isVeg: true, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500' },
  { name: 'Death by Chocolate', description: 'Indulgent dark chocolate cake with molten lava center and vanilla ice cream.', price: 220, category: 'dessert', isVeg: true, image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500' },
  { name: 'Fresh Lime Soda', description: 'Refreshing sparkling water with fresh lemon juice and mint.', price: 90, category: 'beverage', isVeg: true, image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500' },
];

const TABLE_TEMPLATES = [
  { tableNumber: 'T1', capacity: 2, type: 'standard', pricePerHour: 50, image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500' },
  { tableNumber: 'T2', capacity: 4, type: 'indoor', pricePerHour: 100, image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=500' },
  { tableNumber: 'V1', capacity: 6, type: 'vip', pricePerHour: 500, image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=500' },
  { tableNumber: 'O1', capacity: 4, type: 'outdoor', pricePerHour: 150, image: 'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=500' },
];

const HALL_TEMPLATES = [
  { name: 'Royal Banquet Hall', description: 'A grand space perfect for weddings and major corporate events.', capacity: 200, pricePerDay: 50000, type: 'wedding', amenities: ['AC', 'Stage', 'Sound System', 'Parking'], image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800' },
];

async function fullSeed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const restaurants = await Restaurant.find();
    console.log(`Found ${restaurants.length} restaurants to seed.`);

    for (const res of restaurants) {
      console.log(`\n--- Seeding for: ${res.name} ---`);

      // 1. Seed Menu
      const existingMenu = await Menu.countDocuments({ restaurant: res._id });
      if (existingMenu === 0) {
        await Menu.insertMany(MENU_TEMPLATES.map(m => ({ ...m, restaurant: res._id })));
        console.log(`  ✅ Added 5 Menu items`);
      } else {
        console.log(`  ⏭ Menu already exists (Found ${existingMenu} items)`);
      }

      // 2. Seed Tables
      const existingTables = await Table.countDocuments({ restaurant: res._id });
      if (existingTables === 0) {
        await Table.insertMany(TABLE_TEMPLATES.map(t => ({ ...t, restaurant: res._id })));
        console.log(`  ✅ Added 4 Tables`);
      } else {
        console.log(`  ⏭ Tables already exist (Found ${existingTables} tables)`);
      }

      // 3. Seed Halls
      const existingHalls = await Hall.countDocuments({ restaurant: res._id });
      if (existingHalls === 0) {
        await Hall.insertMany(HALL_TEMPLATES.map(h => ({ ...h, restaurant: res._id })));
        console.log(`  ✅ Added 1 Banquet Hall`);
      } else {
        console.log(`  ⏭ Halls already exist (Found ${existingHalls} halls)`);
      }
    }

    console.log('\n🎉 Full database seeding complete!');
  } catch (err) {
    console.error('❌ Seed error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

fullSeed();
