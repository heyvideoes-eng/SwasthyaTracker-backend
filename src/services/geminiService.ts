import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';

/**
 * Use Gemini 1.5 Pro/Flash to extract structured data from lab report images
 */
export async function extractVitalsWithGemini(filePath: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_key') {
    throw new Error("Gemini API Key not configured");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    You are a professional medical assistant. Analyze this health report image and extract key metrics.
    Return ONLY a JSON object with this structure:
    {
      "reportType": "Blood Test / X-Ray / etc",
      "date": "YYYY-MM-DD",
      "metrics": [
        { "name": "HbA1c", "value": "6.5", "unit": "%", "interpretation": "High/Normal" },
        { "name": "Glucose", "value": "110", "unit": "mg/dL", "interpretation": "Normal" }
      ],
      "summary": "Short 1-sentence summary of the report results."
    }
    Extract metrics like Sugar (Fasting/PP), BP (Systolic/Diastolic), HbA1c, Creatinine, Cholesterol, etc.
  `;

  const imageData = fs.readFileSync(filePath);
  const imagePart = {
    inlineData: {
      data: imageData.toString("base64"),
      mimeType: "image/jpeg" // Multer temp storage doesn't give mimeType easily, assuming jpeg/png
    },
  };

  const result = await model.generateContent([prompt, imagePart]);
  const response = await result.response;
  const text = response.text();
  
  // Parse JSON from Gemini response (removing markdown code blocks if present)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
}
