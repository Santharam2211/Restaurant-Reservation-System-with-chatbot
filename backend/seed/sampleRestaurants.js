/**
 * Seed Script — creates sample restaurants with real GPS coordinates
 * Run with: node --experimental-vm-modules backend/seed/sampleRestaurants.js
 * OR:        node backend/seed/sampleRestaurants.js (with Node 18+)
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

import User from '../models/User.js';
import Restaurant from '../models/Restaurant.js';

// ── Sample restaurants with real Chennai / Tamil Nadu coordinates ──
const SAMPLE_RESTAURANTS = [
  {
    name: 'Spice Garden',
    description: 'Authentic South Indian cuisine with a modern twist. Famous for our Chettinad dishes.',
    address: '12, Anna Salai, Chennai',
    location: 'Chennai, Tamil Nadu',
    phone: '9876543210',
    cuisine: 'South Indian',
    openingHours: '8:00 AM - 11:00 PM',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
    rating: 4.5,
    lat: 13.0604,
    lng: 80.2496,
  },
  {
    name: 'The Biryani House',
    description: 'Best Hyderabadi Dum Biryani in the city. 25 years of culinary excellence.',
    address: '56, T Nagar, Chennai',
    location: 'T Nagar, Chennai',
    phone: '9876543211',
    cuisine: 'Mughlai',
    openingHours: '11:00 AM - 11:30 PM',
    image: 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=800',
    rating: 4.7,
    lat: 13.0418,
    lng: 80.2341,
  },
  {
    name: 'Pizza Italia',
    description: 'Authentic Neapolitan pizzas baked in a wood-fired oven. Italian fine dining.',
    address: '8, Nungambakkam High Road, Chennai',
    location: 'Nungambakkam, Chennai',
    phone: '9876543212',
    cuisine: 'Italian',
    openingHours: '12:00 PM - 11:00 PM',
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800',
    rating: 4.3,
    lat: 13.0600,
    lng: 80.2476,
  },
  {
    name: 'Dragon Palace',
    description: 'Premium Chinese and Pan-Asian dining experience with a stunning skyline view.',
    address: '201, Alwarpet, Chennai',
    location: 'Alwarpet, Chennai',
    phone: '9876543213',
    cuisine: 'Chinese',
    openingHours: '12:00 PM - 12:00 AM',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800',
    rating: 4.4,
    lat: 13.0360,
    lng: 80.2547,
  },
  {
    name: 'Coastal Catch',
    description: 'Fresh seafood caught daily. Specializing in Chettinad and Kerala-style fish curries.',
    address: '34, ECR Road, Thiruvanmiyur, Chennai',
    location: 'Thiruvanmiyur, Chennai',
    phone: '9876543214',
    cuisine: 'Seafood',
    openingHours: '11:00 AM - 10:30 PM',
    image: 'https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=800',
    rating: 4.6,
    lat: 12.9832,
    lng: 80.2588,
  },
];

async function seedRestaurants() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB:', process.env.MONGODB_URI);

    // Find any admin user to use as createdBy
    let adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      console.error('❌ No admin user found. Please create an admin account first and try again.');
      process.exit(1);
    }
    console.log(`✅ Using admin user: ${adminUser.name} (${adminUser.email})`);

    let created = 0;
    let skipped = 0;

    for (const data of SAMPLE_RESTAURANTS) {
      // Skip if restaurant with same name already exists
      const existing = await Restaurant.findOne({ name: data.name });
      if (existing) {
        // Update coordinates if they are 0 or missing
        if (!existing.lat || !existing.lng || (existing.lat === 0 && existing.lng === 0)) {
          await Restaurant.findByIdAndUpdate(existing._id, { lat: data.lat, lng: data.lng });
          console.log(`📍 Updated coordinates for existing: ${data.name} → lat=${data.lat}, lng=${data.lng}`);
          created++;
        } else {
          console.log(`⏭  Already exists with coords: ${data.name}`);
          skipped++;
        }
        continue;
      }

      await Restaurant.create({
        ...data,
        createdBy: adminUser._id,
        manager: adminUser._id,
      });
      console.log(`✅ Created: ${data.name} at (${data.lat}, ${data.lng})`);
      created++;
    }

    // Also update ALL existing restaurants that still have lat=0, lng=0
    const zeroCoordRestaurants = await Restaurant.find({
      $or: [
        { lat: 0, lng: 0 },
        { lat: { $exists: false } },
        { lng: { $exists: false } },
      ],
    });

    if (zeroCoordRestaurants.length > 0) {
      console.log(`\n⚠️  Found ${zeroCoordRestaurants.length} restaurant(s) with missing/zero coordinates:`);
      // Assign Chennai center as fallback for these
      const fallbackCoords = [
        { lat: 13.0827, lng: 80.2707 },
        { lat: 13.0750, lng: 80.2800 },
        { lat: 13.0900, lng: 80.2600 },
      ];
      let i = 0;
      for (const r of zeroCoordRestaurants) {
        const coords = fallbackCoords[i % fallbackCoords.length];
        await Restaurant.findByIdAndUpdate(r._id, coords);
        console.log(`  📍 Patched "${r.name}" → lat=${coords.lat}, lng=${coords.lng}`);
        i++;
      }
      console.log(`✅ Patched ${zeroCoordRestaurants.length} restaurants with fallback coordinates.`);
    }

    console.log(`\n🎉 Seeding complete! Created/updated: ${created}, Skipped: ${skipped}`);
    console.log('\nSample restaurants are now available in the nearby search.');
  } catch (err) {
    console.error('❌ Seed error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

seedRestaurants();
