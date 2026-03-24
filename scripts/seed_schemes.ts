import mongoose from 'mongoose';
import Scheme from '../src/models/Scheme';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const schemes = [
  {
    name: 'Ayushman Bharat (PM-JAY)',
    description: 'Providing free health insurance coverage of up to ₹5 lakh per family per year for secondary and tertiary care hospitalization.',
    category: 'general',
    eligibility: 'Families listed in SECC 2011 data, families with Ayushman cards.',
    benefits: 'Cashless treatment at all empanelled public and private hospitals.',
    isActive: true,
  },
  {
    name: 'Janani Suraksha Yojana (JSY)',
    description: 'A safe motherhood intervention under the National Health Mission (NHM).',
    category: 'maternal',
    eligibility: 'Pregnant women from BPL families, SC/ST, and low-performing states.',
    benefits: 'Cash assistance for institutional delivery.',
    isActive: true,
  },
  {
    name: 'Mission Indradhanush',
    description: 'Expanding immunization coverage for all children and pregnant women.',
    category: 'child',
    eligibility: 'Children under 2 years and pregnant women.',
    benefits: 'Full vaccination against 12 preventable diseases.',
    isActive: true,
  },
  {
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    description: 'Maternity benefit program for pregnant and lactating mothers.',
    category: 'maternal',
    eligibility: 'Pregnant and lactating mothers for the first living child of the family.',
    benefits: 'Cash incentive of ₹5,000 in three installments.',
    isActive: true,
  },
  {
    name: 'Rashtriya Bal Swasthya Karyakram (RBSK)',
    description: 'Early identification and early intervention for children from birth to 18 years.',
    category: 'child',
    eligibility: 'Children aged 0-18 years.',
    benefits: 'Free screening and treatment for 4Ds (Defects at birth, Diseases, Deficiencies, Development delays).',
    isActive: true,
  }
];

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI not found');

  try {
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing schemes
    await Scheme.deleteMany({});
    console.log('Cleared existing schemes.');

    // Insert new schemes
    await Scheme.insertMany(schemes);
    console.log('Successfully seeded 5 government schemes!');

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
