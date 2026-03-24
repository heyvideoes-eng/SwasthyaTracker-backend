import axios from 'axios';
import fs from 'fs';

/**
 * Use Microsoft Phi-3.5 Vision on Hugging Face for medical OCR
 */
export async function extractVitalsWithPhiHF(filePath: string) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    throw new Error("Hugging Face API Key not configured");
  }

  const modelId = "microsoft/phi-3.5-vision-instruct";
  const apiUrl = `https://api-inference.huggingface.co/models/${modelId}`;

  const imageData = fs.readFileSync(filePath);
  const base64Image = imageData.toString("base64");

  const prompt = `Analyze this lab report image and extract key medical metrics. 
  Return ONLY a JSON object: 
  {
    "reportType": "str", 
    "date": "YYYY-MM-DD", 
    "metrics": [{"name": "str", "value": "val", "unit": "str", "interpretation": "str"}],
    "summary": "1 sentence"
  }`;

  try {
    const response = await axios.post(
      apiUrl,
      {
        inputs: {
            image: base64Image,
            text: prompt
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30s timeout for vision models
      }
    );

    const text = response.data[0]?.generated_text || "";
    
    // Attempt to parse JSON from the generated text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : { error: "Failed to parse AI response" };
    
  } catch (error: any) {
    console.error("Hugging Face OCR Error:", error.response?.data || error.message);
    throw new Error("Failed to reach Hugging Face API");
  }
}
