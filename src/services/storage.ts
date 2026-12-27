import { readRecord, writeRecord } from './vault';
import { Transaction, Category, BankAccount, SecuritySettings, AILearningRule } from '../types/finance';

const KEYS = {
  TRANSACTIONS: 'kantongku_transactions',
  CATEGORIES: 'kantongku_categories',
  BANKS: 'kantongku_banks',
  SECURITY: 'kantongku_security',
  AI_RULES: 'kantongku_ai_rules',
  THEME: 'kantongku_theme',
  PRIVACY: 'kantongku_privacy_hide',
};

// Default Categories tailored for Indonesian users
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Makanan & Minuman', type: 'expense', icon: 'Utensils', color: '#f59e0b', budgetLimit: 1500000 },
  { id: 'cat-2', name: 'Belanja Bulanan', type: 'expense', icon: 'ShoppingCart', color: '#10b981', budgetLimit: 2000000 },
  { id: 'cat-3', name: 'Transportasi', type: 'expense', icon: 'Car', color: '#3b82f6', budgetLimit: 750000 },
  { id: 'cat-4', name: 'Tagihan & Utilitas', type: 'expense', icon: 'Zap', color: '#ef4444', budgetLimit: 1000000 },
  { id: 'cat-5', name: 'Hiburan & Hobi', type: 'expense', icon: 'Gamepad2', color: '#8b5cf6', budgetLimit: 500000 },
  { id: 'cat-6', name: 'Kesehatan & Perawatan', type: 'expense', icon: 'HeartPulse', color: '#ec4899', budgetLimit: 400000 },
  { id: 'cat-7', name: 'Pendidikan & Buku', type: 'expense', icon: 'GraduationCap', color: '#06b6d4', budgetLimit: 600000 },
  { id: 'cat-8', name: 'Lain-lain', type: 'expense', icon: 'MoreHorizontal', color: '#64748b', budgetLimit: 300000 },
  { id: 'cat-9', name: 'Gaji & Pendapatan', type: 'income', icon: 'Wallet', color: '#10b981' },
  { id: 'cat-10', name: 'Bonus & Freelance', type: 'income', icon: 'TrendingUp', color: '#06b6d4' },
  { id: 'cat-11', name: 'Transfer Masuk', type: 'income', icon: 'ArrowDownLeft', color: '#3b82f6' },
];

export const DEFAULT_SECURITY: SecuritySettings = {
  isPinEnabled: false,
  isBiometricEnabled: false,
  autoLockMinutes: 5,
  encryptionEnabled: true,
};

/**
 * Encrypted Storage Engine using WebCrypto API (AES-GCM 256-bit)
 */
export class StorageService {
  static getItem = readRecord;
  static setItem = writeRecord;

  // Theme Preference
  static getTheme(): 'dark' | 'light' {
    const theme = localStorage.getItem(KEYS.THEME);
    if (theme === 'light' || theme === 'dark') return theme;
    return 'light';
  }

  static saveTheme(theme: 'dark' | 'light'): void {
    localStorage.setItem(KEYS.THEME, theme);
  }

  // Privacy Hide Preference (Hide balances & sensitive info)
  static getPrivacyHide(): boolean {
    return localStorage.getItem(KEYS.PRIVACY) === 'true';
  }

  static savePrivacyHide(hide: boolean): void {
    localStorage.setItem(KEYS.PRIVACY, hide ? 'true' : 'false');
  }

  // Transactions
  static getTransactions(): Transaction[] {
    const data = this.getItem(KEYS.TRANSACTIONS);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveTransactions(transactions: Transaction[]): void {
    this.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }

  static addTransaction(tx: Omit<Transaction, 'id'>): Transaction {
    const current = this.getTransactions();
    const newTx: Transaction = {
      ...tx,
      id: 'tx-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
    };
    current.unshift(newTx);
    this.saveTransactions(current);
    return newTx;
  }

  static updateTransaction(tx: Transaction): void {
    const current = this.getTransactions();
    const index = current.findIndex(t => t.id === tx.id);
    if (index !== -1) {
      current[index] = tx;
      this.saveTransactions(current);
    }
  }

  static deleteTransaction(id: string): void {
    const current = this.getTransactions();
    const filtered = current.filter(t => t.id !== id);
    this.saveTransactions(filtered);
  }

  // Categories
  static getCategories(): Category[] {
    const data = this.getItem(KEYS.CATEGORIES);
    if (!data) {
      this.setItem(KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    try {
      return JSON.parse(data);
    } catch {
      return DEFAULT_CATEGORIES;
    }
  }

  static saveCategories(categories: Category[]): void {
    this.setItem(KEYS.CATEGORIES, JSON.stringify(categories));
  }

  static updateCategoryBudget(categoryId: string, limit: number): void {
    const categories = this.getCategories();
    const cat = categories.find(c => c.id === categoryId);
    if (cat) {
      cat.budgetLimit = limit;
      this.saveCategories(categories);
    }
  }

  // Banks
  static getBanks(): BankAccount[] {
    const data = this.getItem(KEYS.BANKS);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveBanks(banks: BankAccount[]): void {
    this.setItem(KEYS.BANKS, JSON.stringify(banks));
  }

  // Security Settings
  static getSecuritySettings(): SecuritySettings {
    const data = this.getItem(KEYS.SECURITY);
    if (!data) return DEFAULT_SECURITY;
    try {
      return JSON.parse(data);
    } catch {
      return DEFAULT_SECURITY;
    }
  }

  static saveSecuritySettings(settings: SecuritySettings): void {
    this.setItem(KEYS.SECURITY, JSON.stringify(settings));
  }

  // AI Rules
  static getAIRules(): AILearningRule[] {
    const data = this.getItem(KEYS.AI_RULES);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveAIRules(rules: AILearningRule[]): void {
    this.setItem(KEYS.AI_RULES, JSON.stringify(rules));
  }

  // Backup Export JSON
  static exportJSON(): string {
    const payload = {
      app: 'KantongKu',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      transactions: this.getTransactions(),
      categories: this.getCategories(),
      banks: this.getBanks(),

      aiRules: this.getAIRules(),
    };
    return JSON.stringify(payload, null, 2);
  }

  // Backup Export CSV
  static exportCSV(): string {
    const txs = this.getTransactions();
    const headers = ['ID', 'Tanggal', 'Jenis', 'Nominal (Rp)', 'Kategori', 'Merchant', 'Catatan', 'Sumber', 'Bank'];
    const rows = txs.map(t => [
      t.id,
      t.date,
      t.type === 'expense' ? 'Pengeluaran' : 'Pemasukan',
      t.amount,
      `"${t.categoryName}"`,
      `"${t.merchant}"`,
      `"${t.notes || ''}"`,
      t.source,
      t.bankProvider || ''
    ]);
    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  // Import JSON Backup
  static importJSON(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      const validType = (type: unknown) => type === 'income' || type === 'expense';
      if (data.app !== 'KantongKu' || !Array.isArray(data.transactions) ||
          !data.transactions.every((t: Transaction) => t && typeof t.id === 'string' && typeof t.merchant === 'string' &&
            typeof t.categoryName === 'string' && typeof t.categoryId === 'string' && validType(t.type) &&
            /^\d{4}-\d{2}-\d{2}$/.test(t.date) && Number.isFinite(t.amount) && t.amount > 0) ||
          !Array.isArray(data.categories) || !data.categories.every((c: Category) => c && typeof c.id === 'string' && typeof c.name === 'string' && validType(c.type)) ||
          !Array.isArray(data.banks) || !data.banks.every((b: BankAccount) => b && typeof b.id === 'string' && typeof b.accountNumber === 'string' && typeof b.provider === 'string' && Number.isFinite(b.balance)) ||
          !Array.isArray(data.aiRules) || !data.aiRules.every((r: AILearningRule) => r && typeof r.merchantKeyword === 'string' && typeof r.assignedCategoryId === 'string' && Number.isFinite(r.frequency))) return false;

      const records = [[KEYS.TRANSACTIONS,data.transactions],[KEYS.CATEGORIES,data.categories],[KEYS.BANKS,data.banks],[KEYS.AI_RULES,data.aiRules]] as const;
      const previous = records.map(([key]) => localStorage.getItem(key));
      let written = 0;
      try {
        for (const [key, value] of records) {
          this.setItem(key, JSON.stringify(value));
          written++;
        }
      } catch (error) {
        for (let index = written - 1; index >= 0; index--) {
          const key = records[index][0];
          const old = previous[index];
          if (old === null) localStorage.removeItem(key);
          else localStorage.setItem(key, old);
        }
        throw error;
      }
      return true;
    } catch (e) {
      console.error('Failed to import JSON', e);
      return false;
    }
  }

  // Wipe All Data
  static wipeAllData(): void {
    localStorage.removeItem(KEYS.TRANSACTIONS);
    localStorage.removeItem(KEYS.CATEGORIES);
    localStorage.removeItem(KEYS.BANKS);
    localStorage.removeItem(KEYS.SECURITY);
    localStorage.removeItem(KEYS.AI_RULES);
  }

}
