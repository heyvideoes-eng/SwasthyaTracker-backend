import { appwriteClient, databases } from './src/services/appwrite';

async function verifyConnection() {
  try {
    console.log("Attempting to connect to Appwrite...");
    console.log("Endpoint:", process.env.APPWRITE_ENDPOINT);
    console.log("Project ID:", process.env.APPWRITE_PROJECT_ID);
    
    // Attempt to list health records as a connection test
    const response = await databases.listCollections(process.env.APPWRITE_DATABASE_ID || 'swasthya_db');
    console.log("✅ Successfully connected to Appwrite!");
    console.log("Collections found:", response.total);
  } catch (error: any) {
    console.error("❌ Appwrite Connection Failed!");
    console.error("Error Message:", error.message);
    console.error("Please ensure your API key and permissions are correctly set in the Appwrite Console.");
  }
}

verifyConnection();
