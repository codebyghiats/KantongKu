import { useRef, useState } from 'react';
import type { BankAccount, Category, Transaction } from '../types/finance';
import { parseStatement, possibleMatches, type StatementRow } from '../services/statement';
import { StorageService } from '../services/storage';

interface Props {
  banks: BankAccount[];
  categories: Category[];
  transactions: Transaction[];
  onSaved: (transactions: Transaction[]) => void;
  masked: boolean;
}

export function StatementImport({banks,categories,transactions,onSaved,masked}: Props) {
  const [accountId,setAccountId] = useState('');
  const [rows,setRows] = useState<StatementRow[]>([]);
  const [choices,setChoices] = useState<Record<string,string>>({});
  const [message,setMessage] = useState('');
  const [saving,setSaving] = useState(false);
  const request = useRef(0);
  const account = banks.find(bank => bank.id === accountId);
  const showAmount = (amount:number) => masked ? 'Rp ••••' : 'Rp ' + amount.toLocaleString('id-ID');
  const imported = new Set(transactions.map(tx => tx.statementKey).filter(Boolean));
  const selected = rows.filter(row => !imported.has(row.key) && choices[row.key] !== 'skip');
  const template = 'Tanggal;Keterangan;Debit;Kredit\n16/12/2026;Belanja toko;25000;\n17/12/2026;Transfer masuk;;100000\n';

  async function preview(file?: File) {
    const version = ++request.current;
    setRows([]); setChoices({}); setMessage('');
    if (!file || !account) return;
    try {
      if (file.size > 2_000_000) throw Error('Pilih CSV berukuran hingga 2 MB.');
      const parsed = parseStatement(await file.text(),account.id);
      if (version !== request.current) return;
      const defaults = Object.fromEntries(parsed.map(row => [row.key, possibleMatches(row,transactions,account.id).length ? 'skip' : 'new']));
      setChoices(defaults); setRows(parsed);
    } catch (error) {
      if (version === request.current) setMessage(error instanceof Error ? error.message : 'Gagal membaca file.');
    }
  }

  async function save() {
    if (!account || saving) return;
    setSaving(true);
    try {
      await navigator.locks.request('kantongku-statement-import', () => {
        const ledger = StorageService.getTransactions();
        const existing = new Set(ledger.map(tx => tx.statementKey));
        const additions: Transaction[] = [];
        let matched = 0;
        for (const row of selected) {
          if (existing.has(row.key)) continue;
          const action = choices[row.key];
          if (action === 'new') {
            const category = categories.find(c => c.id === (row.type === 'expense' ? 'cat-8' : 'cat-11')) || categories.find(c => c.type === row.type);
            if (!category) throw Error('Tambahkan kategori untuk jenis transaksi ini terlebih dahulu.');
            additions.push({id:crypto.randomUUID(), source:'bank_import', categoryId:category.id, categoryName:category.name,
              merchant:row.merchant, date:row.date, type:row.type, amount:row.amount, bankProvider:account.provider, bankAccountId:account.id, statementKey:row.key});
          } else {
            const tx = possibleMatches(row,ledger,account.id).find(tx => tx.id === action);
            if (!tx) throw Error('Pasangan transaksi sudah digunakan atau berubah. Periksa pilihan lagi.');
            tx.statementKey = row.key; tx.bankAccountId = account.id; tx.bankProvider = account.provider;
            matched++;
          }
          existing.add(row.key);
        }
        const updated = [...additions,...ledger];
        StorageService.saveTransactions(updated);
        onSaved(updated);
        setMessage(additions.length + ' transaksi ditambahkan, ' + matched + ' dicocokkan.');
        setRows([]);
      });
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Impor gagal. Coba lagi.'); }
    finally { setSaving(false); }
  }

  return <section className="glass-card rounded-2xl border p-5 space-y-4">
    <h2 className="text-lg font-semibold">Impor mutasi</h2>
    <p className="text-sm">Pilih akun lokal dan file CSV rupiah. Debit dicatat sebagai pengeluaran dan kredit sebagai pemasukan.</p>
    <a className="underline text-sm" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(template)} download="contoh-mutasi.csv">Unduh contoh format CSV</a>
    <div className="flex flex-wrap items-center gap-4">
      <label>Akun <select aria-label="Akun" className="p-2 rounded border bg-[var(--paper)]" value={accountId} disabled={saving} onChange={e => { request.current++; setAccountId(e.target.value); setRows([]); setMessage(''); }}>
        <option value="">Pilih akun</option>{banks.map(bank => <option key={bank.id} value={bank.id}>{bank.provider} · {bank.accountName}</option>)}
      </select></label>
      {banks.length === 0 ? <p>Tambahkan akun untuk mengimpor mutasi.</p> : <input aria-label="File mutasi CSV" disabled={!account || saving} type="file" accept=".csv,text/csv" onChange={e => { const file=e.target.files?.[0]; e.target.value=''; void preview(file); }} />}
    </div>
    {!!rows.length && <div className="space-y-3">
      <h3 className="font-semibold">Periksa {rows.length} transaksi</h3>
      <div className="max-h-96 overflow-auto divide-y">{rows.map(row => <div key={row.key} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
        <div><strong>{row.merchant}</strong><p>{row.date} · {row.type === 'expense' ? 'Debit' : 'Kredit'} · {showAmount(row.amount)}</p></div>
        {imported.has(row.key) ? <span>Sudah diimpor</span> : <label className="flex flex-col gap-1">{possibleMatches(row,transactions,accountId).length > 0 && <small>Kemungkinan transaksi yang sama</small>}
          <select aria-label={'Tindakan untuk '+row.merchant} className="border rounded p-2 bg-[var(--paper)]" value={choices[row.key]} disabled={saving} onChange={e => setChoices({...choices,[row.key]:e.target.value})}>
            <option value="new">Tambah transaksi baru</option><option value="skip">Lewati</option>
            {possibleMatches(row,transactions,accountId).map(tx => <option key={tx.id} value={tx.id}>Cocokkan dengan {tx.merchant}</option>)}
          </select></label>}
      </div>)}</div>
      <button disabled={!selected.length || saving} onClick={save} className="ink-button px-4 py-2 rounded-xl disabled:opacity-50">Simpan pilihan ({selected.length})</button>
      <button disabled={saving} onClick={() => setRows([])} className="ml-3">Batal</button>
    </div>}
    {message && <p role="status">{message}</p>}
  </section>;
}
