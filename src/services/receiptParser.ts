export function receiptDate(text: string): string {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const local = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/);
  if (!iso && !local) return '';
  const [year, month, day] = iso ? iso.slice(1) : [local![3].length === 2 ? '20' + local![3] : local![3], local![2], local![1]];
  const date = [year, month.padStart(2,'0'), day.padStart(2,'0')].join('-');
  const parsed = new Date(date + 'T12:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : '';
}

function parsePrice(token: string): number | null {
  const format = /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{2})?$/;
  const canonical = format.test(token) ? token : token.replace(/[.,]/g, char => char === '.' ? ',' : '.');
  if (!format.test(canonical)) return null;
  const value = Number(canonical.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseReceipt(text: string) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const candidates = lines.flatMap((line, index) => {
    const label = /^(grand\s*total|total\s*(?:yang\s*harus\s*dibayar|tagihan|bayar|belanja|akhir|pembayaran)|total|jumlah\s*bayar|total\s*due|nett)\b\s*[:=-]?\s*/i.exec(line);
    if (!label) return [];
    const remainder = line.slice(label[0].length).replace(/^(?:rp\.?|idr)\s*$/i, '');
    const token = /^(?:(?:rp\.?|idr)\s*)?([\d.,]+)\s*$/i.exec(remainder || lines[index + 1] || '');
    const amount = token && parsePrice(token[1]);
    return amount ? [{amount, evidence: remainder ? line : line + ' ' + lines[index + 1], rank: label[1].toLowerCase() === 'total' ? 1 : 2}] : [];
  });
  const highestRank = candidates.reduce((rank, candidate) => Math.max(rank, candidate.rank), 0);
  const best = candidates.filter(c => c.rank === highestRank);
  const amount = new Set(best.map(c => c.amount)).size === 1 ? best[0].amount : null;
  const merchant = lines.slice(0, 4).find(line => /[a-z]{2}/i.test(line) && !/^(?:struk|nota|receipt|grand|total|tanggal|tgl|telp|jl\.?|kasir|rp)\b/i.test(line) && !receiptDate(line)) || '';
  return {merchant, amount, date: receiptDate(text), evidence: best.map(c => c.evidence).join('\n'), rawText: text};
}
