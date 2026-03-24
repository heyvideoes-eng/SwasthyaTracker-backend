import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const client = new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT!)
  .setProject(process.env.APPWRITE_PROJECT_ID!)
  .setKey(process.env.APPWRITE_API_KEY!);

const databases = new Databases(client);
const DATABASE_ID = process.env.APPWRITE_DATABASE_ID || 'swasthya_db';

async function migrate() {
  console.log('🔄 Starting Appwrite Migration...');
  
  try {
    // 1. Create Database if it doesn't exist
    try {
      await databases.create(DATABASE_ID, 'Swasthya Tracker Database');
      console.log(`✅ Created Database: ${DATABASE_ID}`);
    } catch (e: any) {
      if (e.code === 409) console.log(`ℹ️ Database ${DATABASE_ID} already exists.`);
      else throw e;
    }

    // 2. Create standard collections based on schema.sql
    const collections = [
      { id: 'users', name: 'Users' },
      { id: 'health_records', name: 'Health Records' },
      { id: 'vaccinations', name: 'Vaccinations' },
      { id: 'government_schemes', name: 'Government Schemes' },
      { id: 'user_schemes', name: 'User Schemes' },
      { id: 'notifications', name: 'Notifications' },
      { id: 'asha_workers', name: 'ASHA Workers' },
      { id: 'appointments', name: 'Appointments' },
      { id: 'med_reminders', name: 'Medication Reminders' },
      { id: 'medication_logs', name: 'Medication Logs' },
      { id: 'documents', name: 'Health Documents' }
    ];

    for (const col of collections) {
      try {
        await databases.createCollection(DATABASE_ID, col.id, col.name);
        console.log(`✅ Created Collection: ${col.name}`);
        
        // 3. Define Attributes for specific collections
        if (col.id === 'users') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'name', 128, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'phone', 15, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'role', 20, false, 'user');
          await databases.createStringAttribute(DATABASE_ID, col.id, 'dob', 32, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'gender', 10, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'aadhaar_last4', 4, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'village', 128, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'district', 128, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'state', 128, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'pincode', 6, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'language', 20, false, 'hindi');
          await databases.createStringAttribute(DATABASE_ID, col.id, 'blood_group', 5, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'ayushmanId', 20, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'expoPushToken', 255, false);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'vaccinations') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'vaccineName', 128, true);
          await databases.createIntegerAttribute(DATABASE_ID, col.id, 'doseNumber', true);
          await databases.createIntegerAttribute(DATABASE_ID, col.id, 'totalDoses', false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'status', 20, true, 'pending');
          await databases.createStringAttribute(DATABASE_ID, col.id, 'scheduledDate', 32, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'completedDate', 32, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'facilityName', 255, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'batchNumber', 100, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'administeredBy', 128, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'notes', 500, false);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'health_records') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'recordType', 50, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'value', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'unit', 50, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'recordedAt', 32, true);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'government_schemes') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'name', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'description', 2000, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'category', 50, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'eligibility', 1000, false);
          await databases.createBooleanAttribute(DATABASE_ID, col.id, 'isActive', true, true);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'user_schemes') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'schemeId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'enrollmentStatus', 50, true, 'applied');
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'asha_workers') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'name', 128, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'phone', 15, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'village', 128, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'district', 128, true);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'appointments') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'ashaWorkerId', 36, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'title', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'dateTime', 32, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'status', 20, true, 'scheduled');
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'documents') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'fileName', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'fileId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'type', 50, false);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'extractedData', 5000, false);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'notifications') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'title', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'message', 500, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'type', 50, true);
          await databases.createBooleanAttribute(DATABASE_ID, col.id, 'isRead', true, false);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }

        if (col.id === 'medication_logs') {
          await databases.createStringAttribute(DATABASE_ID, col.id, 'userId', 36, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'medicationName', 255, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'dosage', 100, true);
          await databases.createStringAttribute(DATABASE_ID, col.id, 'takenAt', 32, true);
          console.log(`   🔸 Attributes defined for ${col.id}`);
        }
        
      } catch (e: any) {
        if (e.code === 409) console.log(`ℹ️ Collection ${col.name} already exists.`);
        else console.error(`❌ Failed to create Collection ${col.name}:`, e.message);
      }
    }

    console.log('🎉 Migration Prep Completed!');
    
  } catch (error) {
    console.error('❌ Migration Failed:', error);
  }
}

migrate();
