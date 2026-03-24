import axios from 'axios';
import fs from 'fs';

/**
 * Use Local Ollama (Phi-3-Vision) for medical OCR
 */
export async function extractVitalsWithPhiOllama(filePath: string) {
  const ollamaUrl = process.env.OLLAMA_HOST || 'http://localhost:11434/api/generate';
  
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
      ollamaUrl,
      {
        model: "phi3:vision",
        prompt: prompt,
        images: [base64Image],
        stream: false,
        format: "json"
      },
      { timeout: 60000 } // Local models can be slow
    );

    return response.data.response ? JSON.parse(response.data.response) : { error: "Failed to parse Ollama response" };
  } catch (error: any) {
    console.error("Ollama OCR Error:", error.message);
    throw new Error("Failed to reach Ollama AI service. Ensure 'ollama run phi3-vision' is available.");
  }
}
