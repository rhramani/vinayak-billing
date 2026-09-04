import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Download,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import ProfitDrillDownModal from '../components/invoice/ProfitDrillDownModal';

export default function ProfitAndLoss() {
  const [preset, setPreset] = useState('thisMonth');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drilldownOpen, setDrilldownOpen] = useState(false);

  const fetchPL = async () => {
    setLoading(true);
    try {
      let query = `?preset=${preset}`;
      if (preset === 'custom' && customStart && customEnd) {
        query += `&startDate=${customStart}&endDate=${customEnd}`;
      }
      const res = await api.get(`/reports/profit-loss${query}`);
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load P&L:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPL();
  }, [preset, customStart, customEnd]);

  const handleExport = () => {
    const s = data || {};
    const exportSummary = [
      { Metric: 'Sales Revenue (Base Total)', Amount: s.salesRevenue },
      { Metric: 'Product Purchase Cost (Snapshot)', Amount: -s.productCost },
      { Metric: 'Labour & Service Charges', Amount: s.labourIncome },
      { Metric: 'Discounts & Direct Deductions', Amount: -((s.discounts || 0) + (s.otherCharges || 0)) },
      { Metric: 'GROSS PROFIT', Amount: s.grossProfit },
      { Metric: 'Business Operating Expenses', Amount: -s.totalExpenses },
      { Metric: 'FINAL NET PROFIT / (LOSS)', Amount: s.netProfit },
    ];
    exportToExcel(exportSummary, `Profit_and_Loss_Statement_${preset}`);
  };

  const s = data || {};

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Profit & Loss</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Transparent breakdown of sales revenue, snapshot product costs, expenses, and net profit.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExport}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium border border-gray-300 shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export Statement</span>
          </button>
          <button
            onClick={() => setDrilldownOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Audit Drill-Down</span>
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'thisWeek', label: 'This Week' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'lastMonth', label: 'Last Month' },
            { id: 'custom', label: 'Custom Range' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                preset === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-600">From:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-white border border-gray-300 rounded-md px-2.5 py-1 text-gray-900 focus:outline-none focus:border-blue-600"
            />
            <span className="text-gray-600">To:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-white border border-gray-300 rounded-md px-2.5 py-1 text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        )}
      </div>

      {/* 3 High Level Headline Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Gross Profit
          </span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">{formatINR(s.grossProfit)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Revenue minus product costs + labour</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Operating Expenses
          </span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">{formatINR(s.totalExpenses)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Shop rent, salaries, utilities, misc</span>
        </div>

        {/* Strongest visual element */}
        <div
          onClick={() => setDrilldownOpen(true)}
          className={`bg-white border p-5 rounded-xl shadow-sm cursor-pointer transition-all hover:border-gray-300 ${
            s.netProfit >= 0 ? 'border-emerald-300 bg-emerald-50/20' : 'border-red-300 bg-red-50/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
              Net {s.netProfit >= 0 ? 'Profit' : 'Loss'}
            </span>
            <span className="text-[11px] text-blue-600 font-medium flex items-center">
              View drill-down <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </span>
          </div>
          <span
            className={`text-2xl font-bold mt-2 block ${
              s.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {formatINR(s.netProfit)}
          </span>
          <span className="text-[11px] text-gray-500 block mt-1">
            Exact net takeaway for the period
          </span>
        </div>
      </div>

      {/* Accounting Statement Breakdown Box */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm p-6 max-w-3xl">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Statement Breakdown ({preset.toUpperCase()})
        </h2>

        <div className="border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-100 text-xs font-mono">
          <div className="p-3.5 flex justify-between items-center bg-gray-50 font-semibold font-sans">
            <span className="text-gray-900">Total Invoices Billed ({s.salesCount || 0} Invoices)</span>
            <span className="text-gray-900 font-bold">{formatINR(s.grandSales)}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center text-gray-800">
            <span className="font-sans">Revenue (Base Item Sales)</span>
            <span className="font-bold">{formatINR(s.salesRevenue)}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center text-red-600">
            <span className="font-sans">- Cost of Goods Sold (Snapshot)</span>
            <span>-{formatINR(s.productCost)}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center text-emerald-600">
            <span className="font-sans">+ Labour & Installation Charges</span>
            <span>+{formatINR(s.labourIncome)}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center text-red-600">
            <span className="font-sans">- Invoice Discounts & Other Costs</span>
            <span>-{formatINR((s.discounts || 0) + (s.otherCharges || 0))}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center bg-gray-50 font-bold text-gray-900 text-sm">
            <span className="font-sans">GROSS PROFIT</span>
            <span className="text-emerald-600">{formatINR(s.grossProfit)}</span>
          </div>

          <div className="p-3.5 flex justify-between items-center text-amber-600">
            <span className="font-sans">- Shop Operating Expenses</span>
            <span>-{formatINR(s.totalExpenses)}</span>
          </div>

          <div
            className={`p-4 flex justify-between items-center font-bold text-base border-t-2 border-gray-300 ${
              s.netProfit >= 0 ? 'bg-emerald-50/40 text-emerald-700' : 'bg-red-50/40 text-red-700'
            }`}
          >
            <span className="font-sans">NET {s.netProfit >= 0 ? 'PROFIT' : 'LOSS'}</span>
            <span className="text-lg">{formatINR(s.netProfit)}</span>
          </div>
        </div>
      </div>

      {/* Audit drilldown modal */}
      <ProfitDrillDownModal
        isOpen={drilldownOpen}
        onClose={() => setDrilldownOpen(false)}
        preset={preset}
        customRange={{ start: customStart, end: customEnd }}
      />
    </div>
  );
}
