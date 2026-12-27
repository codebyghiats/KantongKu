import { localDate } from '../services/localDate';
import React from 'react';
import {
  PieChart as PieChartIcon,
  BarChart3,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Info,
  CheckCircle2,
  AlertCircle,
  PiggyBank,
  Zap,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Transaction, Category } from '../types/finance';

interface VisualReportsProps {
  transactions: Transaction[];
  categories: Category[];
}

const flowColors = { income: '#168576', expense: '#D16A31' };

export const VisualReports: React.FC<VisualReportsProps> = ({ transactions, categories }) => {
  // Current month filtering
  const currentMonth = localDate().slice(0, 7);
  const monthTxs = transactions.filter(t => t.date.startsWith(currentMonth));

  const totalIncome = monthTxs.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = monthTxs.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const netCashFlow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashFlow / totalIncome) * 100) : 0;

  // 1. Category Expense Distribution
  const categoryMap: Record<string, { name: string; value: number; color: string }> = {};

  monthTxs
    .filter(t => t.type === 'expense')
    .forEach(t => {
      const catObj = categories.find(c => c.id === t.categoryId);
      const color = catObj ? catObj.color : '#10b981';
      if (!categoryMap[t.categoryName]) {
        categoryMap[t.categoryName] = { name: t.categoryName, value: 0, color };
      }
      categoryMap[t.categoryName].value += t.amount;
    });

  const categoryData = Object.values(categoryMap).sort((a, b) => b.value - a.value);

  // Highest spending category
  const topCategory = categoryData[0];
  const topCatPercentage = totalExpense > 0 && topCategory ? Math.round((topCategory.value / totalExpense) * 100) : 0;


  // 2. Dynamic Real-Time Monthly Trend Data (starts from user's actual first transaction month)
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthlyGroupMap: Record<string, { monthKey: string; label: string; Pemasukan: number; Pengeluaran: number }> = {};

  transactions.forEach(t => {
    if (!t.date) return;
    const yearMonth = t.date.slice(0, 7); // e.g. "2026-07"
    const [year, monthStr] = yearMonth.split('-');
    const monthIdx = Math.max(0, Math.min(11, parseInt(monthStr, 10) - 1));
    const label = `${MONTH_NAMES[monthIdx]} ${year.slice(2)}`;

    if (!monthlyGroupMap[yearMonth]) {
      monthlyGroupMap[yearMonth] = { monthKey: yearMonth, label, Pemasukan: 0, Pengeluaran: 0 };
    }

    if (t.type === 'income') {
      monthlyGroupMap[yearMonth].Pemasukan += t.amount;
    } else {
      monthlyGroupMap[yearMonth].Pengeluaran += t.amount;
    }
  });

  const sortedMonthKeys = Object.keys(monthlyGroupMap).sort();
  const monthlyData = sortedMonthKeys.map(key => ({
    month: monthlyGroupMap[key].label,
    Pemasukan: monthlyGroupMap[key].Pemasukan,
    Pengeluaran: monthlyGroupMap[key].Pengeluaran,
  }));

  // Fallback if no transactions exist yet
  if (monthlyData.length === 0) {
    const now = new Date();
    const currLabel = `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear().toString().slice(2)}`;
    monthlyData.push({
      month: currLabel,
      Pemasukan: 0,
      Pengeluaran: 0,
    });
  }

  // 3. Top Merchants Breakdown
  const merchantMap: Record<string, { count: number; total: number }> = {};
  monthTxs
    .filter(t => t.type === 'expense')
    .forEach(t => {
      if (!merchantMap[t.merchant]) {
        merchantMap[t.merchant] = { count: 0, total: 0 };
      }
      merchantMap[t.merchant].count += 1;
      merchantMap[t.merchant].total += t.amount;
    });

  const topMerchants = Object.entries(merchantMap)
    .map(([merchant, data]) => ({ merchant, count: data.count, amount: data.total }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // Micro-transaction insights (Indomaret, GoFood, Coffee)
  const microTxs = monthTxs.filter(t => t.type === 'expense' &&
    /indomaret|alfamart|gofood|grabfood|kopi|starbucks/i.test(t.merchant)
  );
  const microTotal = microTxs.reduce((acc, t) => acc + t.amount, 0);

  const today = new Date();
  const previousStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const previousEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  previousEnd.setDate(Math.min(today.getDate(), previousEnd.getDate()));
  const from = localDate(previousStart);
  const to = localDate(previousEnd);
  const expenses = transactions.filter(tx => tx.type === 'expense');
  const previous = expenses.filter(tx => tx.date >= from && tx.date <= to);
  const current = expenses.filter(tx => tx.date.startsWith(currentMonth) && tx.date <= localDate(today));
  const sumExpenses = (rows: Transaction[]) => rows.reduce((sum, tx) => sum + tx.amount, 0);
  const difference = sumExpenses(current) - sumExpenses(previous);

  const formatYAxisTick = (val: number) => {
    if (val === 0) return '0';
    if (val >= 1000000000) {
      const b = val / 1000000000;
      return `${Number.isInteger(b) ? b : b.toFixed(1)}Mlyr`;
    }
    if (val >= 1000000) {
      const m = val / 1000000;
      return `${Number.isInteger(m) ? m : m.toFixed(1)}Jt`;
    }
    if (val >= 1000) {
      const k = val / 1000;
      return `${Number.isInteger(k) ? k : k.toFixed(0)}rb`;
    }
    return `${val}`;
  };

  return (
    <div className="space-y-6 pb-16 md:pb-6">
      
      {/* Title */}
      <div>
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-neutral-500/10 border border-neutral-500/20 text-neutral-700 dark:text-neutral-400 text-xs font-semibold mb-2">
          <PieChartIcon className="w-3.5 h-3.5" />
          <span>Laporan & Analisis Finansial Lanjutan</span>
        </div>
        <h1 className="text-2xl font-semibold text-neutral-900 dark:text-white tracking-tight">
          Laporan Visual & Penjelasan Insight
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Grafik interaktif beserta narasi analisis keuangan, alokasi anggaran, dan potensi penghematan.
        </p>
      </div>

      {/* Financial Health Summary Cards with Narrative Explanations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Cash Flow Health Status */}
        <div className="glass-card rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            <span>Kesehatan Arus Kas</span>
            <div className="p-1.5 rounded-xl bg-neutral-500/10 text-neutral-600 dark:text-neutral-400">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-lg font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
              <span>{monthTxs.length ? (netCashFlow >= 0 ? 'Surplus atau seimbang' : 'Defisit') : 'Belum ada transaksi'}</span>
              <span className="text-xs font-normal text-neutral-600 dark:text-neutral-400">({savingsRate}% disimpan)</span>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
              {!monthTxs.length ? 'Catat transaksi untuk melihat arus kas.' : netCashFlow >= 0
                ? `Net cash flow Anda bernilai positif sebesar Rp ${netCashFlow.toLocaleString('id-ID')}. Anda berhasil menyisihkan ${savingsRate}% dari total pemasukan.`
                : `Pengeluaran Anda melebihi pemasukan bulan ini sebesar Rp ${Math.abs(netCashFlow).toLocaleString('id-ID')}. Disarankan mengevaluasi anggaran non-primer.`}
            </p>
          </div>
        </div>

        {/* Top Category Spending Narrative */}
        <div className="glass-card rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            <span>Kategori Terboros</span>
            <div className="p-1.5 rounded-xl bg-neutral-500/10 text-neutral-600 dark:text-neutral-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-lg font-semibold text-neutral-900 dark:text-white">
              {topCategory ? topCategory.name : 'Belum Ada Data'}
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
              {topCategory
                ? `Pengeluaran di kategori ${topCategory.name} menyedot Rp ${topCategory.value.toLocaleString('id-ID')} (${topCatPercentage}% dari total pengeluaran).`
                : 'Belum ada catatan pengeluaran bulan ini.'}
            </p>
          </div>
        </div>

        {/* Actionable Micro-Spending Insight */}
        <div className="glass-card rounded-2xl p-5 border border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            <span>Belanja harian tercatat</span>
            <div className="p-1.5 rounded-xl bg-neutral-500/10 text-neutral-600 dark:text-neutral-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-neutral-900 dark:text-white">
              {microTxs.length > 0 ? `${microTxs.length} Transaksi Jajan & Minimarket` : 'Belum ada transaksi terkait'}
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
              {microTxs.length > 0
                ? `Total belanja minimarket & pesan makanan mencapai Rp ${microTotal.toLocaleString('id-ID')}.`
                : 'Belum ada transaksi terkait pada periode ini.'}
            </p>
            {previous.length > 0 && current.length > 0 && <details>
              <summary>Bandingkan pengeluaran hingga hari ini</summary>
              <p>Selisih terhadap {from} sampai {to}: Rp {difference.toLocaleString('id-ID')}</p>
              {[...current, ...previous].map(tx => <p key={tx.id}>{tx.date} · {tx.merchant} · Rp {tx.amount.toLocaleString('id-ID')}</p>)}
            </details>}
            {microTxs.length > 0 && <details><summary>Lihat transaksi</summary>{microTxs.map(tx => <p key={tx.id}>{tx.date} · {tx.merchant} · Rp {tx.amount.toLocaleString('id-ID')}</p>)}</details>}
          </div>
        </div>

      </div>

      {/* Visual Charts Row 1: Bar Chart & Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Income vs Expense Bar Chart */}
        <div className="glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <span>Perbandingan Pemasukan vs Pengeluaran</span>
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Tren perbandingan dana masuk dan pengeluaran per bulan.
            </p>
          </div>

          <div className="flex gap-4 text-xs mb-3"><span className="flex items-center gap-2"><i className="w-3 h-3" style={{ backgroundColor: flowColors.income }} />Pemasukan</span><span className="flex items-center gap-2"><i className="w-3 h-3" style={{ backgroundColor: flowColors.expense }} />Pengeluaran</span></div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="month" stroke="#858585" fontSize={11} tickLine={false} />
                <YAxis stroke="#858585" fontSize={11} tickLine={false} tickFormatter={formatYAxisTick} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#171717', borderColor: '#404040', borderRadius: '12px', fontSize: '12px', color: '#ffffff' }}
                  itemStyle={{ color: '#ffffff', fontSize: '12px', fontWeight: 'bold' }}
                  labelStyle={{ color: '#858585', fontSize: '11px' }}
                  formatter={(value: number, name: string) => [`Rp ${value.toLocaleString('id-ID')}`, name]}
                />
                <Bar dataKey="Pemasukan" fill={flowColors.income} radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pengeluaran" fill={flowColors.expense} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-400 flex items-start space-x-2">
            <Info className="w-4 h-4 text-neutral-600 dark:text-neutral-400 shrink-0 mt-0.5" />
            <span>
              <strong>Penjelasan:</strong> Batang hijau menunjukkan total pemasukan, sedangkan batang jingga menunjukkan pengeluaran. Usahakan tinggi batang hijau selalu melampaui batang jingga.
            </span>
          </div>
        </div>

        {/* Category Expense Distribution Donut Chart */}
        <div className="glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
              <PieChartIcon className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
              <span>Alokasi Pengeluaran per Kategori</span>
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Persentase pembagian dana ke setiap kategori kebutuhan.
            </p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {categoryData.length === 0 ? (
              <div className="text-xs text-neutral-400">Belum ada data pengeluaran.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map(entry => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#171717', borderColor: '#404040', borderRadius: '12px', fontSize: '12px', color: '#ffffff' }}
                    itemStyle={{ color: '#ffffff', fontSize: '12px', fontWeight: 'bold' }}
                    labelStyle={{ color: '#858585', fontSize: '11px' }}
                    formatter={(value: any) => [`Rp ${Number(value).toLocaleString('id-ID')}`, 'Nominal']}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Interactive Legend List with Percentages */}
          <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800 max-h-36 overflow-y-auto">
            {categoryData.map((cat, idx) => {
              const pct = totalExpense > 0 ? Math.round((cat.value / totalExpense) * 100) : 0;
              return (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-neutral-700 dark:text-neutral-300 font-medium">{cat.name}</span>
                  </div>
                  <div className="flex items-center space-x-2 font-semibold text-neutral-900 dark:text-white">
                    <span>{pct}%</span>
                    <span className="text-xs text-neutral-400 font-normal">
                      (Rp {cat.value.toLocaleString('id-ID')})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Row 2: Top Merchants Leaderboard */}
      <div className="glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            <span>Top Merchant Pengeluaran Terbesar</span>
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Toko, vendor, atau penyedia layanan dengan akumulasi transaksi tertinggi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {topMerchants.map((m, idx) => (
            <div
              key={m.merchant}
              className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <span className="w-7 h-7 rounded-xl bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center font-semibold text-xs text-neutral-600 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-700">
                  #{idx + 1}
                </span>
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-white">{m.merchant}</h4>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">{m.count} kali transaksi</span>
                </div>
              </div>
              <span className="text-xs font-semibold text-neutral-900 dark:text-white">
                Rp {m.amount.toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
