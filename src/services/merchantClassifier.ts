import type { Transaction } from '../types/finance';

// TF-IDF nearest neighbours over merchant names explicitly labelled on this device.
function tokens(name: string) {
  return new Set(name.normalize('NFKC').toLowerCase().match(/\p{L}{2,}/gu) || []);
}

export function classifyMerchant(name: string, history: Transaction[], allowed: Set<string>) {
  const query = tokens(name);
  const records = history.filter(tx => allowed.has(tx.categoryId) &&
    (tx.source === 'manual' || tx.userCorrectedAi)).map(tx => ({label: tx.categoryId, words: tokens(tx.merchant)}));
  if (!query.size || !records.length) return null;

  const frequency = new Map<string, number>();
  for (const row of records) for (const word of row.words) frequency.set(word, (frequency.get(word) || 0) + 1);
  const weight = (word: string) => (1 + Math.log((records.length + 1) / (1 + (frequency.get(word) || 0)))) ** 2;
  const norm = (words: Set<string>) => Math.sqrt([...words].reduce((sum, word) => sum + weight(word), 0));
  const queryNorm = norm(query);
  const neighbours = records.map(row => {
    const overlap = [...query].filter(word => row.words.has(word)).reduce((sum, word) => sum + weight(word), 0);
    return {label: row.label, similarity: overlap / (queryNorm * norm(row.words) || 1)};
  }).filter(row => row.similarity >= 0.45).sort((a,b) => b.similarity - a.similarity).slice(0,3);
  const votes = new Map<string,number>();
  for (const row of neighbours) votes.set(row.label,(votes.get(row.label) || 0) + row.similarity);
  const [first,second] = [...votes].sort((a,b) => b[1] - a[1]);
  if (!first || (second && first[1] - second[1] < 0.15)) return null;
  return { categoryId: first[0], similarity: neighbours.find(row => row.label === first[0])!.similarity };
}
