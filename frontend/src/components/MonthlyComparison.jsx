import React from 'react';

export function MonthlyComparison({ current, previous, loading }) {
  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const getChange = (currentValue, previousValue) => {
    const currentAmount = Number(currentValue || 0);
    const previousAmount = Number(previousValue || 0);

    if (previousAmount === 0) {
      return currentAmount === 0 ? '0%' : 'New';
    }

    const percentage =
      ((currentAmount - previousAmount) / Math.abs(previousAmount)) * 100;

    return `${percentage > 0 ? '+' : ''}${percentage.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
    );
  }

  const metrics = [
    {
      label: 'Income',
      current: current?.totalIncome,
      previous: previous?.totalIncome
    },
    {
      label: 'Expenses',
      current: current?.totalExpense,
      previous: previous?.totalExpense
    }
  ];

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
      <h2 className="text-sm font-bold text-slate-900">
        Monthly Comparison
      </h2>
      <p className="text-xs text-slate-500 mt-1">
        Compared with the previous month
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-500">
              {metric.label}
            </p>
            <p className="text-lg font-bold text-slate-900 mt-2">
              {formatCurrency(metric.current)}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Previous: {formatCurrency(metric.previous)}
            </p>
            <p className="text-xs font-semibold text-indigo-600 mt-2">
              Change: {getChange(metric.current, metric.previous)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
