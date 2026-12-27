import { Capacitor } from '@capacitor/core';
import React, { useState } from 'react';
import {
  Scan,
  Upload,
  Camera,
  CheckCircle2,
  FileText,
  RefreshCw,
  Image as ImageIcon,
  Edit3
} from 'lucide-react';
import { OCRResult, Category, Transaction } from '../types/finance';
import { OCRService } from '../services/ocrService';
import { StorageService } from '../services/storage';
import { AICategorizerService } from '../services/aiCategorizer';
import confetti from 'canvas-confetti';

interface ReceiptScannerProps {
  categories: Category[];
  onSaveScannedTransaction: (tx: Omit<Transaction, 'id'>) => void;
}

export const ReceiptScanner: React.FC<ReceiptScannerProps> = ({
  categories,
  onSaveScannedTransaction,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatusMsg, setScanStatusMsg] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<OCRResult | null>(null);

  // Editable Form Fields
  const [editMerchant, setEditMerchant] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const [notice, setNotice] = useState('');
  React.useEffect(() => () => { if (previewImage) URL.revokeObjectURL(previewImage); }, [previewImage]);
  const [offlineReady, setOfflineReady] = useState(Capacitor.isNativePlatform());
  React.useEffect(() => {
    if (!Capacitor.isNativePlatform() && import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(() => setOfflineReady(true));
    }
  }, []);
  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreviewImage(objectUrl);
    setIsScanning(true);
    setScannedResult(null);

    setNotice('');
    try {
      const result = await OCRService.scanReceipt(file, categories, (progress, status) => {
        setScanProgress(progress);
        setScanStatusMsg(status);
      });

      setScannedResult(result);

      setEditMerchant(result.merchant);
      setEditAmount(result.amount?.toString() ?? '');
      setEditDate(result.date);
      setEditCategory(result.suggestedCategoryId);
      setEditNotes('Diimpor via OCR Scan Struk');
    } catch {
      setNotice('Foto belum bisa dibaca. Coba kembali atau catat transaksi secara manual.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveScanned = () => {
    if (!editMerchant.trim() || !editDate || !editCategory || !Number.isFinite(Number(editAmount)) || Number(editAmount) <= 0) {
      setNotice('Lengkapi toko, nominal positif, tanggal, dan kategori.');
      return;
    }
    const duplicate = StorageService.getTransactions().some(tx => tx.type === 'expense' && tx.date === editDate &&
      tx.amount === Number(editAmount) && (tx.bankProvider || tx.merchant.trim().toLowerCase() === editMerchant.trim().toLowerCase()));
    if (duplicate && !window.confirm('Transaksi serupa sudah tercatat. Simpan lagi?')) return;

    const catObj = categories.find(c => c.id === editCategory);
    const categoryName = catObj ? catObj.name : 'Belanja Bulanan';

    onSaveScannedTransaction({
      amount: parseFloat(editAmount),
      type: 'expense',
      categoryId: editCategory,
      categoryName,
      date: editDate,
      merchant: editMerchant,
      notes: editNotes,
      source: 'ocr',
      aiConfidence: scannedResult?.confidence,
      isAiCategorized: editCategory === scannedResult?.suggestedCategoryId,
      userCorrectedAi: editCategory !== scannedResult?.suggestedCategoryId,
    });

    if (editCategory !== scannedResult?.suggestedCategoryId) AICategorizerService.recordUserFeedback(editMerchant, editCategory);
    setNotice('');
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.6 }
    });

    setScannedResult(null);
    setPreviewImage(null);
  };

  return (
    <div className="space-y-6 pb-16 md:pb-6">
      
      {/* Title */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-neutral-500/10 border border-neutral-500/20 text-neutral-700 dark:text-neutral-400 text-xs font-semibold mb-2">
          <Scan className="w-3.5 h-3.5" />
          <span>{offlineReady ? 'Pemindai siap dipakai offline' : 'Pemindaian lokal · siapkan aset saat online'}</span>
        </div>
        <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white tracking-tight">OCR Scan Struk Belanja</h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Foto struk atau upload file untuk mengekstrak nominal, tanggal, merchant, dan kategori secara otomatis.
        </p>
      </div>

      {notice && <p role="alert">{notice}</p>}
      {/* Upload Box */}
      {!scannedResult && (
        <div className="glass-card rounded-2xl p-8 border border-neutral-200 dark:border-neutral-800 text-center relative overflow-hidden shadow-sm dark:shadow-sm">
          
          <input
            type="file"
            accept="image/*"
            id="receipt-file-input"
            className="hidden"
            onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void handleFileUpload(file); }}
          />

          <input type="file" id="receipt-camera" accept="image/*" capture="environment" className="hidden" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void handleFileUpload(file); }} />
          {!isScanning ? (
            <div className="space-y-6">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-neutral-500/10 border border-neutral-500/20 flex items-center justify-center text-neutral-600 dark:text-neutral-400">
                <Scan className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Upload atau Ambil Foto Struk</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto mt-1">
                  Mendukung struk Indomaret, Alfamart, Starbucks, GoFood, PLN, Pertamina, & toko lokal.
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <label
                  htmlFor="receipt-file-input"
                  className="px-6 py-3 rounded-2xl ink-button font-semibold text-xs shadow-sm cursor-pointer transition active:scale-95 flex items-center space-x-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih Foto dari Galeri</span>
                </label>

                <label
                  htmlFor="receipt-camera"
                  className="px-6 py-3 rounded-2xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-800 dark:text-white font-semibold text-xs border border-neutral-300 dark:border-neutral-700 cursor-pointer transition active:scale-95 flex items-center space-x-2"
                >
                  <Camera className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                  <span>Kamera HP</span>
                </label>
              </div>

            </div>
          ) : (
            <div className="space-y-6 py-6">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 flex items-center justify-center animate-spin">
                <RefreshCw className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{scanStatusMsg || 'Memproses OCR...'}</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Sistem sedang menganalisis teks & nominal struk</p>
              </div>

              <div className="w-full max-w-xs mx-auto bg-neutral-200 dark:bg-neutral-900 h-2 rounded-full overflow-hidden border border-neutral-300 dark:border-neutral-800">
                <div
                  className="bg-neutral-700 h-full transition-colors duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
              <span className="text-xs text-neutral-600 dark:text-neutral-400 font-semibold">{scanProgress}%</span>
            </div>
          )}

        </div>
      )}

      {/* Scanned Result Review */}
      {scannedResult && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
              <FileText className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
              <span>Hasil Pembacaan Teks Struk</span>
            </h3>

            <p>{scannedResult.evidence || 'Periksa total pada foto dan isi nominal.'}</p>
            <details><summary>Teks yang terbaca</summary><pre className="whitespace-pre-wrap">{scannedResult.rawText}</pre></details>
            {previewImage ? (
              <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 max-h-64 flex items-center justify-center bg-neutral-900">
                <img src={previewImage} alt="Struk Preview" className="object-contain max-h-64 w-full" />
              </div>
            ) : (
              <div className="bg-neutral-100 dark:bg-neutral-950 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 font-mono text-xs text-neutral-800 dark:text-neutral-300 whitespace-pre-wrap max-h-64 overflow-y-auto">
                {scannedResult.rawText}
              </div>
            )}

            <button
              onClick={() => setScannedResult(null)}
              className="w-full py-2.5 rounded-2xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 transition"
            >
              Scan Struk Lain
            </button>
          </div>

          <div className="lg:col-span-2 glass-card rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-neutral-800 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                <span>Koreksi & Konfirmasi Transaksi</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                Periksa hasil ekstraksi OCR di bawah ini sebelum disimpan.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">Nama Merchant / Toko</label>
                <input
                  type="text"
                  value={editMerchant}
                  onChange={e => setEditMerchant(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm font-semibold text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">Total Nominal Bayar (Rp)</label>
                <input
                  type="number"
                  value={editAmount}
                  onChange={e => setEditAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-base font-semibold text-neutral-600 dark:text-neutral-400 focus:outline-none focus:border-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                  Kategori Transaksi
                </label>
                <select
                  value={editCategory}
                  onChange={e => setEditCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500"
                >
                  {categories
                    .filter(c => c.type === 'expense')
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">Tanggal Struk</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1">Catatan Struk</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-neutral-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex justify-end space-x-3">
              <button
                onClick={() => setScannedResult(null)}
                className="px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Batal
              </button>
              <button
                onClick={handleSaveScanned}
                className="px-6 py-2.5 rounded-xl ink-button font-semibold text-xs transition flex items-center space-x-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Transaksi Keuangan</span>
              </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
