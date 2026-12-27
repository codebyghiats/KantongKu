import { createWorker, OEM } from 'tesseract.js';
import { Category, OCRResult } from '../types/finance';
import { AICategorizerService } from './aiCategorizer';
import { parseReceipt } from './receiptParser';

export class OCRService {
  static async scanReceipt(image: Blob, categories: Category[], progress: (value: number, status: string) => void): Promise<OCRResult> {
    progress(0, 'Menyiapkan pemindai lokal');
    const worker = await createWorker('ind+eng', OEM.LSTM_ONLY, {
      workerPath: '/ocr/worker.min.js',
      corePath: '/ocr/tesseract-core-lstm.wasm.js',
      langPath: '/ocr',
      logger: message => {
        if (message.status === 'recognizing text') progress(Math.round(message.progress * 100), 'Membaca struk');
      }
    });
    try {
      const {data} = await worker.recognize(image);
      const fields = parseReceipt(data.text);
      const prediction = AICategorizerService.predictCategory(fields.merchant, data.text, categories.filter(c => c.type === 'expense'));
      return {...fields, suggestedCategoryId: prediction.categoryId, suggestedCategoryName: prediction.categoryName, confidence: prediction.confidence};
    } finally {
      await worker.terminate();
    }
  }
}
