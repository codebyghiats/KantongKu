import { useEffect, useState } from 'react';
import { registerPlugin } from '@capacitor/core';
import type { Category, Transaction, TransactionType } from '../types/finance';
import { StorageService } from '../services/storage';
import { localDate } from '../services/localDate';

interface Notice {
  id: string;
  time: number;
  type: TransactionType;
  amount: number;
}
interface State {
  source: string;
  enabled: boolean;
  failed: boolean;
  rows: Notice[];
}
const notices = registerPlugin<{
  list(): Promise<State>;
  settings(): Promise<void>;
  configure(options: { source: string }): Promise<void>;
  dismiss(options: { id: string }): Promise<void>;
}>('BankNotices');

export function NoticeInbox({categories, onSaved, masked}: {
  categories: Category[];
  onSaved: (ledger: Transaction[]) => void;
  masked: boolean;
}) {
  const [state, setState] = useState<State>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function refresh() {
    try { setState(await notices.list()); }
    catch { setMessage('Gagal membaca antrean. Coba muat ulang.'); }
  }
  useEffect(() => {
    void refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  async function configure(source: string) {
    if (state?.rows.length && !confirm('Hapus semua draf notifikasi sebelum mengubah sumber?')) return;
    try {
      await notices.configure({source});
      setMessage('');
      await refresh();
    } catch { setMessage('Pengaturan sumber gagal disimpan.'); }
  }

  async function review(row: Notice, save: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      if (save) {
        const ledger = StorageService.getTransactions();
        const id = 'notice-' + row.id;
        if (!ledger.some(tx => tx.id === id)) {
          const date = localDate(new Date(row.time));
          const similar = ledger.some(tx => tx.date === date && tx.type === row.type && tx.amount === row.amount);
          if (similar && !confirm('Nominal, tanggal, dan jenis yang sama sudah ada. Tambahkan transaksi lain?')) return;
          const provider = state?.source === 'com.bca' ? 'BCA mobile' : 'BRImo';
          const category = categories.find(c => c.id === (row.type === 'income' ? 'cat-11' : 'cat-8')) || categories.find(c => c.type === row.type);
          if (!category) throw Error();
          ledger.unshift({id, date, type:row.type, amount:row.amount, merchant:provider,
            bankProvider:provider, source:'notification', categoryId:category.id, categoryName:category.name});
          StorageService.saveTransactions(ledger);
          onSaved(ledger);
        }
      }
      await notices.dismiss({id:row.id});
      setMessage(save ? 'Transaksi tersimpan. Detail bisa diedit di Transaksi.' : 'Draf dihapus.');
      await refresh();
    } catch { setMessage('Periksa riwayat dan muat ulang antrean sebelum mencoba lagi.'); }
    finally { setBusy(false); }
  }

  return <section className="glass-card rounded-2xl border p-5 space-y-4 text-sm">
    <h2 className="text-lg font-semibold">Catat dari notifikasi</h2>
    <p>Android memberi akses ke notifikasi perangkat. KantongKu hanya memproses sumber pilihanmu. Hingga 100 draf terakhir disimpan terenkripsi di HP sampai ditinjau.</p>
    <label className="block">Sumber transaksi
      <select className="block w-full border rounded-xl bg-[var(--paper)] p-3 mt-2" value={state?.source || ''} disabled={busy} onChange={e => void configure(e.target.value)}>
        <option value="">Nonaktif</option>
        <option value="com.bca">BCA mobile</option>
        <option value="id.co.bri.brimo">BRImo</option>
      </select>
    </label>
    <div className="flex flex-wrap gap-3">
      <button className="ink-button px-4 py-3 rounded-xl" onClick={() => notices.settings().catch(() => setMessage('Buka akses notifikasi di pengaturan Android.'))}>
        {state?.enabled ? 'Kelola izin Android' : 'Buka izin notifikasi'}
      </button>
      <button className="p-3" onClick={refresh}>Muat ulang</button>
    </div>
    {state?.failed && <p role="alert">Ada notifikasi yang gagal disimpan. Periksa mutasi bank.</p>}
    {state?.source && !state.enabled && <p>Aktifkan akses notifikasi untuk KantongKu di pengaturan Android.</p>}
    {state?.enabled && state.source && !state.rows.length && <p>Belum ada draf. Periksa mutasi untuk transaksi yang terlewat.</p>}
    {message && <p role="status">{message}</p>}
    {state?.rows.map(row => <div key={row.id} className="border-t pt-3">
      <p>{new Date(row.time).toLocaleString('id-ID')}</p>
      <strong>{row.type === 'income' ? 'Masuk' : 'Keluar'} · Rp {masked ? '••••' : row.amount.toLocaleString('id-ID')}</strong>
      <div className="flex gap-3 mt-2">
        <button className="ink-button rounded-xl px-4 py-3" disabled={busy || masked} onClick={() => review(row,true)}>Catat transaksi</button>
        <button className="p-3" disabled={busy} onClick={() => review(row,false)}>Abaikan</button>
      </div>
    </div>)}
  </section>;
}