/**
 * Process raw text from lab reports into structured health metrics
 */
export function processOCRResults(text: string) {
  const result: any = {
    metrics: []
  };

  // ─── REGEX PATTERNS ───
  // Looking for common lab markers and their values
  const patterns = [
    { name: 'HbA1c', regex: /HbA1c[:\s]+(\d+\.?\d*)/i },
    { name: 'Fasting Sugar', regex: /Fasting[:\s]+(\d+\.?\d*)\s*mg\/dL/i },
    { name: 'Post Prandial Sugar', regex: /PP[:\s]+(\d+\.?\d*)\s*mg\/dL/i },
    { name: 'Systolic BP', regex: /Systolic[:\s]+(\d{2,3})/i },
    { name: 'Diastolic BP', regex: /Diastolic[:\s]+(\d{2,3})/i },
    { name: 'Creatinine', regex: /Creatinine[:\s]+(\d+\.?\d*)/i }
  ];

  patterns.forEach(p => {
    const match = text.match(p.regex);
    if (match) {
      result.metrics.push({
        name: p.name,
        value: match[1],
        confidence: 0.9 // Basic confidence score
      });
    }
  });

  // Attempt to find a date
  const dateMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
  if (dateMatch) {
    result.reportDate = dateMatch[0];
  }

  return result;
}
