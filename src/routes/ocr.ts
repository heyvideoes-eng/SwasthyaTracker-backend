import { Router } from 'express';
import multer from 'multer';
import Tesseract from 'tesseract.js';
import { processOCRResults } from '../services/ocrProcessor';
import { extractVitalsWithPhiHF } from '../services/phiHFService';
import { extractVitalsWithPhiOllama } from '../services/phiOllamaService';
import fs from 'fs';

const router = Router();
const upload = multer({ dest: 'uploads/' });

/**
 * POST /api/ocr/parse
 * Receives an image, performs OCR (via HF Phi or Tesseract), and returns structured vital data.
 */
router.post('/parse', upload.single('report'), async (req: any, res: any) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No report image uploaded' });
  }

  try {
    console.log(`Processing report: ${req.file.originalname}`);
    
    let structuredData;
    const hfKey = process.env.HUGGINGFACE_API_KEY as string;
    const ollamaEnabled = process.env.ENABLE_OLLAMA === 'true';

    try {
      if (ollamaEnabled) {
        console.log("Using local Ollama (Phi-3 Vision) for OCR...");
        structuredData = await extractVitalsWithPhiOllama(req.file.path);
      } else if (hfKey) {
        console.log("Using Microsoft Phi-3.5 Vision (Hugging Face) for OCR...");
        structuredData = await extractVitalsWithPhiHF(req.file.path);
      } else {
        console.log("No AI keys found. Falling back to basic Tesseract OCR...");
        const { data: { text } } = await Tesseract.recognize(req.file.path, 'eng');
        structuredData = processOCRResults(text);
      }
    } catch (aiError) {
      console.error("AI OCR failed, falling back to Tesseract:", aiError);
      const { data: { text } } = await Tesseract.recognize(req.file.path, 'eng');
      structuredData = processOCRResults(text);
    }

    // Cleanup temp file
    if (req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      data: structuredData
    });
  } catch (error: any) {
    console.error('OCR Error:', error);
    if (req.file && req.file.path) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Failed to process report: ' + error.message });
  }
});

export default router;

