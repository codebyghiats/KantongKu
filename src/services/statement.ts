import type { Transaction, TransactionType } from '../types/finance';

export interface StatementRow {
  date: string;
  merchant: string;
  amount: number;
  type: TransactionType;
  key: string;
}

function csv(text: string, delimiter: string) {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '"' && text[i + 1] === '"') { field += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (!quoted && c === delimiter) { row.push(field.trim()); field = ''; }
    else if (!quoted && c === '\n') { rows.push([...row,field.trim()]); row = []; field = ''; }
    else field += c;
  }
  if (quoted) throw Error('Tanda kutip CSV belum ditutup.');
  rows.push([...row,field.trim()]);
  return rows;
}

function rupiah(raw: string) {
  const value = raw.replace(/^rp\.?\s*/i,'');
  if (!value || value === '-') return 0;
  const id = /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/;
  const normalized = id.test(value) ? value : value.replace(/[.,]/g,c => c === '.' ? ',' : '.');
  return id.test(normalized) ? Number(normalized.replace(/\./g,'').replace(',','.')) : NaN;
}

export function parseStatement(raw: string, account: string): StatementRow[] {
  const text = raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const first = text.trimStart().split('\n')[0];
  const rows = csv(text.trim(),first.includes(';') ? ';' : ',');
  const header = rows.shift()!.map(value => value.toLowerCase());
  const columns = ['tanggal','keterangan','debit','kredit'].map(name => header.indexOf(name));
  if (columns.includes(-1)) throw Error('CSV memerlukan kolom Tanggal, Keterangan, Debit, dan Kredit.');
  const occurrences = new Map<string,number>();
  const parsed: StatementRow[] = [];
  for (const [i,row] of rows.entries()) {
    if (row.every(field => !field)) continue;
    const [rawDate,merchant,db,cr] = columns.map(index => row[index] ?? '');
    const date = rawDate.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/,'$3-$2-$1');
    const day = new Date(date + 'T00:00:00Z');
    const debit = rupiah(db), credit = rupiah(cr);
    if (row.length !== header.length || !merchant || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(day.getTime()) || !day.toISOString().startsWith(date) ||
      !Number.isFinite(debit + credit) || !Number.isSafeInteger(Math.round((debit + credit)*100)) || (debit > 0) === (credit > 0))
      throw Error('Periksa baris ' + (i + 2) + '. Isi tanggal valid, keterangan, dan satu nominal debit atau kredit.');
    const type = debit ? 'expense' : 'income';
    const amount = debit || credit;
    const signature = JSON.stringify([account,date,type,amount,merchant.toLowerCase().replace(/\s+/g,' ')]);
    const occurrence = (occurrences.get(signature) || 0) + 1;
    occurrences.set(signature,occurrence);
    parsed.push({date,merchant,type,amount,key:signature + ':' + occurrence});
  }
  if (!parsed.length) throw Error('File tidak berisi transaksi.');
  return parsed;
}

export function possibleMatches(row: StatementRow, ledger: Transaction[], account: string) {
  return ledger.filter(tx => !tx.statementKey && (!tx.bankAccountId || tx.bankAccountId === account) &&
    tx.date === row.date && tx.type === row.type && tx.amount === row.amount);
}
