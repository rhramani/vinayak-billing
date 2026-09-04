import React, { useState, useEffect } from 'react';
import { CircleDollarSign, Calendar, Download } from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate, toInputDateFormat } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';

export default function CashSummary() {
  const [selectedDate, setSelectedDate] = useState(toInputDateFormat(new Date()));
  const [openingCash, setOpeningCash] = useState(5000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/cash-summary?date=${selectedDate}&openingCash=${openingCash}`);
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load cash summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [selectedDate, openingCash]);

  const handleExport = () => {
    const s = data || {};
    const exportRows = [
      { Parameter: 'Opening Cash in Drawer', Amount: s.openingCash },
      { Parameter: 'Cash Sales & Customer Collections', Amount: s.cashSalesAndCollections },
      { Parameter: 'Less Cash Expenses Paid', Amount: -s.cashExpenses },
      { Parameter: 'Less Supplier Cash Payments Paid', Amount: -s.supplierCashPayments },
      { Parameter: 'NET CLOSING CASH IN DRAWER', Amount: s.closingCash },
      { Parameter: 'UPI Collections', Amount: s.collectionsByMethod?.upi || 0 },
      { Parameter: 'Card Collections', Amount: s.collectionsByMethod?.card || 0 },
      { Parameter: 'Bank Transfer Collections', Amount: s.collectionsByMethod?.bank || 0 },
      { Parameter: 'Cheque Collections', Amount: s.collectionsByMethod?.cheque || 0 },
      { Parameter: 'TOTAL ALL MULTI-CHANNEL COLLECTIONS', Amount: s.collectionsByMethod?.total || 0 },
    ];
    exportToExcel(exportRows, `Cash_Summary_Reconciliation_${selectedDate}`);
  };

  const s = data || {};

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Cash Summary & Reconciliation</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Physical cash drawer reconciliation and multi-channel payment verification.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExport}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium border border-gray-300 shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export Summary</span>
          </button>
        </div>
      </div>

      {/* Date & Opening Cash Input */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center space-x-3 text-xs w-full sm:w-auto">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span className="text-gray-700 font-medium">Select Day:</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-gray-900 text-xs focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="flex items-center space-x-3 text-xs w-full sm:w-auto">
          <span className="text-gray-700 font-medium">Opening Cash in Drawer:</span>
          <div className="relative">
            <span className="absolute left-3 top-1.5 text-gray-400">₹</span>
            <input
              type="number"
              min="0"
              value={openingCash}
              onChange={(e) => setOpeningCash(Number(e.target.value))}
              className="bg-white border border-gray-300 rounded-lg pl-7 pr-3 py-1.5 text-gray-900 text-xs font-bold w-32 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Cash Drawer Reconciliation Sheet */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm p-6">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Daily Cash Drawer Calculation ({formatDate(s.date)})
          </h2>
          <span className="text-xs text-blue-600 font-medium">Physical Cash Only</span>
        </div>

        <div className="space-y-3 font-mono text-xs max-w-xl mx-auto">
          <div className="flex justify-between items-center text-gray-700 p-3 rounded-lg bg-gray-50 border border-gray-100">
            <span className="font-sans">Opening Cash (Drawer Balance)</span>
            <span className="text-gray-900 font-bold">{formatINR(s.openingCash)}</span>
          </div>

          <div className="flex justify-between items-center text-emerald-700 p-3 rounded-lg bg-emerald-50/50 border border-emerald-100">
            <span className="font-sans">+ Cash Sales & Customer Collections</span>
            <span className="font-bold">+{formatINR(s.cashSalesAndCollections)}</span>
          </div>

          <div className="flex justify-between items-center text-red-600 p-3 rounded-lg bg-red-50/50 border border-red-100">
            <span className="font-sans">- Cash Business Expenses Paid</span>
            <span className="font-bold">-{formatINR(s.cashExpenses)}</span>
          </div>

          <div className="flex justify-between items-center text-red-600 p-3 rounded-lg bg-red-50/50 border border-red-100">
            <span className="font-sans">- Supplier Cash Payments Paid</span>
            <span className="font-bold">-{formatINR(s.supplierCashPayments)}</span>
          </div>

          <div className="border-t-2 border-gray-300 pt-3 flex justify-between items-center text-base font-bold text-gray-900 p-3.5 rounded-lg bg-gray-50 border border-gray-200">
            <span className="font-sans">EXPECTED CLOSING CASH IN DRAWER</span>
            <span className="text-emerald-600 text-lg">{formatINR(s.closingCash)}</span>
          </div>
        </div>
      </div>

      {/* Multi-channel Collections for the Day */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
          All Collections for the Day
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-500 block mb-1">Cash Inflow</span>
            <span className="font-bold text-gray-900 text-sm">
              {formatINR(s.collectionsByMethod?.cash)}
            </span>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-500 block mb-1">UPI / QR</span>
            <span className="font-bold text-blue-600 text-sm">{formatINR(s.collectionsByMethod?.upi)}</span>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-500 block mb-1">Card (POS)</span>
            <span className="font-bold text-gray-900 text-sm">{formatINR(s.collectionsByMethod?.card)}</span>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-500 block mb-1">Bank (NEFT)</span>
            <span className="font-bold text-gray-900 text-sm">{formatINR(s.collectionsByMethod?.bank)}</span>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-500 block mb-1">Cheque</span>
            <span className="font-bold text-gray-900 text-sm">
              {formatINR(s.collectionsByMethod?.cheque)}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-sm font-bold">
          <span className="text-gray-700">Total All Channels:</span>
          <span className="text-blue-600 text-base">{formatINR(s.collectionsByMethod?.total)}</span>
        </div>
      </div>
    </div>
  );
}
