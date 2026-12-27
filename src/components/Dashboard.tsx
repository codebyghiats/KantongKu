import { localDate } from '../services/localDate';
import React from 'react';
import { Scan, PlusCircle, Landmark, AlertTriangle, ChevronRight, Wallet } from 'lucide-react';
import { Transaction, Category, BankAccount, BudgetStatus } from '../types/finance';

interface DashboardProps {
  totalBalance: number;
  transactions: Transaction[];
  categories: Category[];
  banks: BankAccount[];
  budgetStatuses: BudgetStatus[];
  setActiveTab: (tab: string) => void;
  onOpenAddModal: () => void;
  onTriggerBankSync: () => void;
  isPrivacyHide: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  categories,
  banks,
  budgetStatuses,
  totalBalance,
  setActiveTab,
  onOpenAddModal,
  onTriggerBankSync,
  isPrivacyHide,
}) => {
  // Calculate totals for current month
  const currentMonth = localDate().slice(0, 7); // YYYY-MM
  const monthTransactions = transactions.filter(t => t.date.startsWith(currentMonth));

  const totalIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);


  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100)) : 0;

  // Find warnings or over-budget categories
  const warningBudgets = budgetStatuses.filter(b => b.status === 'warning' || b.status === 'danger');

  // Recent 5 transactions
  const recentTxs = transactions.slice(0, 5);

  return (
    <div className="space-y-6 pb-16 md:pb-6">
      
      <section className="ledger-summary">
        <div className="ledger-heading">
          <div>
            <p className="ledger-period">{new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</p>
            <h1>Total saldo</h1>
            <p className="ledger-balance">{isPrivacyHide ? 'Rp ••••••' : `Rp ${totalBalance.toLocaleString('id-ID')}`}</p>
            <p className="ledger-meta">{banks.filter(bank => bank.isConnected).length} akun lokal aktif</p>
          </div>
          <div className="ledger-actions">
            <button onClick={onOpenAddModal}><PlusCircle size={18} />Catat transaksi</button>
            <button onClick={() => setActiveTab('ocr')}><Scan size={18} />Pindai struk</button>
          </div>
        </div>
        <dl className="ledger-totals">
          <div><dt>Pemasukan</dt><dd>{isPrivacyHide ? '••••••' : `Rp ${totalIncome.toLocaleString('id-ID')}`}</dd></div>
          <div><dt>Pengeluaran</dt><dd>{isPrivacyHide ? '••••••' : `Rp ${totalExpense.toLocaleString('id-ID')}`}</dd></div>
          <div><dt>Rasio tabungan</dt><dd>{isPrivacyHide ? '•••' : `${savingsRate}%`}</dd></div>
        </dl>
      </section>

      {/* Budget Warning Banner (If any category near limit) */}
      {!isPrivacyHide && warningBudgets.length > 0 && (
        <div className="bg-neutral-500/10 border border-neutral-500/30 rounded-2xl p-4 flex items-start space-x-3 text-neutral-800 dark:text-neutral-200">
          <AlertTriangle className="w-5 h-5 text-neutral-600 dark:text-neutral-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-semibold text-neutral-900 dark:text-neutral-300">Peringatan Anggaran: </span>
            {warningBudgets.map(b => (
              <span key={b.categoryId} className="mr-2">
                {b.categoryName} ({b.percentage}% dari limit Rp {b.limit.toLocaleString('id-ID')})
              </span>
            ))}
          </div>
          <button
            onClick={() => setActiveTab('budget')}
            className="text-xs font-semibold text-neutral-700 dark:text-neutral-400 hover:underline shrink-0"
          >
            Kelola Anggaran
          </button>
        </div>
      )}

      {/* Main Grid: Recent Transactions & Bank Sync Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Recent Transactions */}
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Transaksi terbaru</h2>
            </div>
            <button
              onClick={() => setActiveTab('transactions')}
              className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:underline flex items-center space-x-1"
            >
              <span>Lihat semua</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {recentTxs.length === 0 ? (
              <div className="text-center py-8 text-neutral-400 text-xs">
                Transaksi yang kamu catat akan muncul di sini.
              </div>
            ) : (
              recentTxs.map(tx => (
                <div
                  key={tx.id}
                  className="ledger-row"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-semibold text-xs ${
                        tx.type === 'income'
                          ? 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                          : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
                        <span>{tx.merchant}</span>
                        {tx.source === 'ocr' && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-neutral-500/10 dark:bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 font-semibold">
                            OCR
                          </span>
                        )}
                        {(tx.source === 'bank_sync' || tx.source === 'bank_import' || tx.source === 'notification') && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-neutral-500/10 dark:bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 font-semibold">
                            {tx.bankProvider || 'Sync'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1 flex-wrap mt-0.5">
                        <span>{tx.categoryName}</span>
                        <span>•</span>
                        <time className="whitespace-nowrap" dateTime={tx.date}>{new Date(tx.date + 'T12:00:00').toLocaleDateString('id-ID', {day:'numeric',month:'short'})}</time>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 whitespace-nowrap">
                    <div
                      className={`text-xs font-semibold ${
                        tx.type === 'income' ? 'text-neutral-600 dark:text-neutral-400' : 'text-neutral-900 dark:text-neutral-100'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'} {isPrivacyHide ? 'Rp ••••••••' : `Rp ${tx.amount.toLocaleString('id-ID')}`}
                    </div>

                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 1 Col: Bank Integration Status */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center space-x-2">
                <Landmark className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
                <span>Bank & E-Wallet</span>
              </h3>
              <button
                onClick={() => setActiveTab('banks')}
                className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:underline"
              >
                Kelola
              </button>
            </div>

            <div className="space-y-2.5 mb-4">
              {banks.slice(0, 4).map(b => (
                <div
                  key={b.id}
                  className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800"
                >
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-neutral-900 dark:text-white">{b.provider}</span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">{b.accountName}</span>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      b.isConnected
                        ? 'bg-neutral-500/10 dark:bg-neutral-500/20 text-neutral-600 dark:text-neutral-400 border border-neutral-500/20'
                        : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {b.isConnected ? 'Saldo awal aktif' : 'Saldo awal nonaktif'}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setActiveTab('banks')}
              className="w-full py-2.5 rounded-2xl bg-neutral-500/10 hover:bg-neutral-500/20 text-neutral-700 dark:text-neutral-400 border border-neutral-500/20 text-xs font-semibold transition flex items-center justify-center space-x-2"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Impor mutasi</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
