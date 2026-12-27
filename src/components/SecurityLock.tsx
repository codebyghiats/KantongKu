import { verifyPin as matchesPin } from '../services/pin';
import React, { useState } from 'react';
import { Lock, Fingerprint, KeyRound, ShieldCheck, AlertCircle } from 'lucide-react';
import { SecuritySettings } from '../types/finance';

interface SecurityLockProps {
  settings: SecuritySettings;
  onUnlock: () => void;
}

export const SecurityLock: React.FC<SecurityLockProps> = ({ settings, onUnlock }) => {
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleNumClick = (digit: string) => {
    if (pinInput.length < 4) {
      const updated = pinInput + digit;
      setPinInput(updated);
      setErrorMsg('');

      if (updated.length === 4) {
        verifyPin(updated);
      }
    }
  };

  const handleDelete = () => {
    setPinInput(prev => prev.slice(0, -1));
    setErrorMsg('');
  };

  const verifyPin = async (pin: string) => {
    if (await matchesPin(pin, settings.pinHash)) {
      onUnlock();
    } else {
      setErrorMsg('PIN salah. Coba lagi.');
      setPinInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm glass-card rounded-2xl p-8 border border-neutral-500/30 text-center shadow-2xl relative overflow-hidden bg-neutral-900 text-white">
        <div className="mx-auto w-16 h-16 bg-neutral-500/10 border border-neutral-500/30 rounded-2xl flex items-center justify-center text-neutral-400 mb-4">
          <Lock className="w-8 h-8" />
        </div>

        <h2 className="text-2xl font-semibold text-white mb-1">KantongKu Terkunci</h2>
        <p className="text-xs text-neutral-400 mb-6">Masukkan PIN 4-digit untuk mengakses data keuangan Anda</p>

        {/* PIN Indicators */}
        <div className="flex justify-center space-x-4 mb-6">
          {[0, 1, 2, 3].map(idx => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border transition-colors duration-200 ${
                pinInput.length > idx
                  ? 'bg-neutral-400 border-neutral-400 scale-110 shadow-lg '
                  : 'border-neutral-600 bg-neutral-800'
              }`}
            />
          ))}
        </div>

        {errorMsg && (
          <div className="flex items-center justify-center space-x-2 text-neutral-400 text-xs mb-4 bg-neutral-500/10 p-2.5 rounded-xl border border-neutral-500/20">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 mb-6 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              onClick={() => handleNumClick(num)}
              className="h-14 rounded-2xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xl font-semibold text-white transition active:scale-95 flex items-center justify-center shadow"
            >
              {num}
            </button>
          ))}
          <span />
          <button
            onClick={() => handleNumClick('0')}
            className="h-14 rounded-2xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xl font-semibold text-white transition active:scale-95 flex items-center justify-center shadow"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-sm font-semibold text-neutral-300 flex items-center justify-center transition active:scale-95"
          >
            Hapus
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-neutral-800 text-xs text-neutral-400 flex items-center justify-center space-x-1">
          <KeyRound className="w-3.5 h-3.5 text-neutral-400" />
          <span>Kunci aplikasi</span>
        </div>
      </div>
    </div>
  );
};
