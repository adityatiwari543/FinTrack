import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '../components/Navbar';
import { MonthPicker } from '../components/MonthPicker';
import { SummaryCards } from '../components/SummaryCards';
import { MonthlyComparison } from '../components/MonthlyComparison';
import { CategoryChart } from '../components/CategoryChart';
import { TransactionList } from '../components/TransactionList';
import { TransactionModal } from '../components/TransactionModal';
import { transactionApi } from '../api/transactions';
import { PlusCircle, Download } from 'lucide-react';

export function DashboardPage() {
  // Current month default: YYYY-MM
  const getCurrentMonthStr = () => {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  };

  const [currentMonth, setCurrentMonth] = useState(getCurrentMonthStr());
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [previousSummary, setPreviousSummary] = useState(null);
  const [comparisonLoading, setComparisonLoading] = useState(true);

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filterType, setFilterType] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [search, setSearch] = useState('');
  const [txLoading, setTxLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);
      const data = await transactionApi.getSummary(currentMonth);
      setSummary(data);
    } catch (err) {
      console.error('Error fetching summary:', err);
      showToast(err.message || 'Failed to load summary', 'error');
    } finally {
      setSummaryLoading(false);
    }
  }, [currentMonth]);

  // Fetch transactions
  const fetchTransactions = useCallback(async (page = 1) => {
    try {
      setTxLoading(true);
      const data = await transactionApi.getTransactions({
        month: currentMonth,
        type: filterType || undefined,
        category: filterCategory || undefined,
        search: search.trim() || undefined,
        page,
        limit: 10
      });
      setTransactions(data.transactions || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      console.error('Error fetching transactions:', err);
      showToast(err.message || 'Failed to load transactions', 'error');
    } finally {
      setTxLoading(false);
    }
  }, [currentMonth, filterType, filterCategory, search]);

  const fetchPreviousSummary = useCallback(async () => {
    try {
      setComparisonLoading(true);

      const [year, month] = currentMonth.split('-').map(Number);
      const previousDate = new Date(Date.UTC(year, month - 2, 1));
      const previousMonth = `${previousDate.getUTCFullYear()}-${String(
        previousDate.getUTCMonth() + 1
      ).padStart(2, '0')}`;

      const data = await transactionApi.getSummary(previousMonth);
      setPreviousSummary(data);
    } catch (err) {
      console.error('Error fetching previous month summary:', err);
      setPreviousSummary(null);
    } finally {
      setComparisonLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    fetchSummary();
    fetchPreviousSummary();
    fetchTransactions(1);
  }, [fetchSummary, fetchPreviousSummary, fetchTransactions]);

  // Export all transactions matching the active filters
  const handleExportCSV = async () => {
    try {
      setExportLoading(true);

      const allTransactions = [];
      let page = 1;
      let totalPages = 1;

      do {
        const data = await transactionApi.getTransactions({
          month: currentMonth,
          type: filterType || undefined,
          category: filterCategory.trim() || undefined,
          page,
          limit: 100
        });

        allTransactions.push(...(data.transactions || []));
        totalPages = data.pagination?.totalPages || 1;
        page += 1;
      } while (page <= totalPages);

      if (allTransactions.length === 0) {
        showToast('No transactions available to export', 'error');
        return;
      }

      const csvCell = (value, protectFormula = false) => {
        let text = String(value ?? '');

        if (protectFormula && /^[\s]*[=+\-@]/.test(text)) {
          text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
      };

      const headers = ['Date', 'Type', 'Category', 'Note', 'Amount'];
      const rows = allTransactions.map((tx) => [
        csvCell(tx.date),
        csvCell(tx.type, true),
        csvCell(tx.category, true),
        csvCell(tx.note, true),
        csvCell(tx.amount)
      ]);

      const csvContent = '\uFEFF' + [
        headers.map((value) => csvCell(value)).join(','),
        ...rows.map((row) => row.join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], {
        type: 'text/csv;charset=utf-8;'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `fintrack-transactions-${currentMonth}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showToast(`Exported ${allTransactions.length} transactions successfully`);
    } catch (err) {
      console.error('Error exporting transactions:', err);
      showToast(err.message || 'Failed to export transactions', 'error');
    } finally {
      setExportLoading(false);
    }
  };

  const handleSaveTransaction = async (formData) => {
    if (editingTransaction && editingTransaction.id) {
      await transactionApi.updateTransaction(editingTransaction.id, formData);
      showToast('Transaction updated successfully');
    } else {
      await transactionApi.createTransaction(formData);
      showToast('Transaction recorded successfully');
    }
    fetchSummary();
    fetchTransactions(pagination.page);
  };

  const handleDeleteTransaction = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await transactionApi.deleteTransaction(id);
      showToast('Transaction deleted');
      fetchSummary();
      fetchTransactions(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to delete', 'error');
    }
  };

  const handleOpenAddModal = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tx) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar onRefreshNeeded={() => { fetchSummary(); fetchTransactions(pagination.page); }} />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Controls: Title, Month Selector, Action Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Financial Overview</h1>
            <p className="text-xs text-slate-500">Track income, monitor spending, and manage budget alerts</p>
          </div>

          <div className="flex items-center gap-3">
            <MonthPicker
              currentMonth={currentMonth}
              onMonthChange={(newMonth) => setCurrentMonth(newMonth)}
            />

            <button
              onClick={handleExportCSV}
              disabled={exportLoading}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-4 w-4" />
              <span>{exportLoading ? 'Exporting...' : 'Export CSV'}</span>
            </button>

            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/20 transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Record Transaction</span>
            </button>
          </div>
        </div>

        {/* Toast Alert */}
        {toastMessage && (
          <div className={`p-3 rounded-xl text-xs font-semibold transition flex items-center justify-between ${
            toastMessage.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}>
            <span>{toastMessage.msg}</span>
            <button onClick={() => setToastMessage(null)} className="ml-2 font-bold">×</button>
          </div>
        )}

        {/* 3 Summary Cards */}
        <SummaryCards summary={summary} loading={summaryLoading} />

        {/* Monthly Comparison */}
        <MonthlyComparison
          current={summary}
          previous={previousSummary}
          loading={summaryLoading || comparisonLoading}
        />

        {/* Category Breakdown Chart */}
        <CategoryChart
          categories={summary?.categoryBreakdown || []}
          totalExpense={summary?.totalExpense || 0}
          loading={summaryLoading}
        />

        {/* Transaction History Table */}
        <TransactionList
          transactions={transactions}
          pagination={pagination}
          loading={txLoading}
          filterType={filterType}
          filterCategory={filterCategory}
          search={search}
          onSearchChange={setSearch}
          onFilterTypeChange={(type) => setFilterType(type)}
          onFilterCategoryChange={(cat) => setFilterCategory(cat)}
          onPageChange={(p) => fetchTransactions(p)}
          onEdit={handleOpenEditModal}
          onDelete={handleDeleteTransaction}
        />
      </main>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTransaction}
        transaction={editingTransaction}
      />
    </div>
  );
}
