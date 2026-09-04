import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Download } from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');

  const fetchPurchases = async () => {
    setLoading(true);
    try {
      let query = `?search=${encodeURIComponent(search)}`;
      if (paymentStatus) query += `&paymentStatus=${paymentStatus}`;
      const res = await api.get(`/purchases${query}`);
      if (res.success) setPurchases(res.data);
    } catch (err) {
      console.error('Failed to load purchases:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, [paymentStatus]);

  const handleExport = () => {
    const data = purchases.map((p) => ({
      'Purchase #': p.purchaseNumber,
      Date: formatDate(p.transactionDate),
      Supplier: p.supplierName,
      'Bill #': p.supplierBillNumber || '-',
      Subtotal: p.subtotal,
      Discount: p.discount,
      GST: p.gstTotal,
      'Grand Total': p.grandTotal,
      'Paid Amount': p.paidAmount,
      'Pending Amount': p.pendingAmount,
      Status: p.paymentStatus,
    }));
    exportToExcel(data, 'Purchases_Report');
  };

  const totalPurchasesAmount = purchases.reduce((sum, p) => sum + p.grandTotal, 0);
  const totalPaidAmount = purchases.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPendingAmount = purchases.reduce((sum, p) => sum + p.pendingAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Purchases</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Wholesale distributor purchases, restock bills, and supplier payables.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExport}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium border border-gray-300 shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export Excel</span>
          </button>
          <Link
            to="/purchases/new"
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Purchase</span>
          </Link>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Total Purchased ({purchases.length})
          </span>
          <span className="text-xl font-bold text-gray-900 mt-1 block">{formatINR(totalPurchasesAmount)}</span>
        </div>
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Paid to Suppliers
          </span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">{formatINR(totalPaidAmount)}</span>
        </div>
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Supplier Debt Pending
          </span>
          <span className="text-xl font-bold text-amber-600 mt-1 block">{formatINR(totalPendingAmount)}</span>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchPurchases()}
            placeholder="Search purchase number, supplier name, or bill number..."
            className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </div>

        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
        >
          <option value="">All Payment Statuses</option>
          <option value="PAID">Fully Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="UNPAID">Credit / Pending</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Purchase #</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Supplier</th>
                <th className="p-3.5">Bill #</th>
                <th className="p-3.5 text-right">Bill Total</th>
                <th className="p-3.5 text-right">Paid</th>
                <th className="p-3.5 text-right">Pending</th>
                <th className="p-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {purchases.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-semibold text-blue-600 font-mono">{p.purchaseNumber}</td>
                  <td className="p-3.5 text-gray-500">{formatDate(p.transactionDate)}</td>
                  <td className="p-3.5 font-medium text-gray-900">{p.supplierName}</td>
                  <td className="p-3.5 text-gray-500 font-mono">{p.supplierBillNumber || '-'}</td>
                  <td className="p-3.5 text-right font-bold text-gray-900 text-sm">{formatINR(p.grandTotal)}</td>
                  <td className="p-3.5 text-right font-medium text-emerald-600">{formatINR(p.paidAmount)}</td>
                  <td className="p-3.5 text-right font-medium text-amber-600">{formatINR(p.pendingAmount)}</td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        p.paymentStatus === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : p.paymentStatus === 'PARTIAL'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {p.paymentStatus === 'PAID' ? '● Paid' : p.paymentStatus === 'PARTIAL' ? '● Partial' : '● Pending'}
                    </span>
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && !loading && (
                <tr>
                  <td colSpan="8" className="p-12 text-center text-gray-400">
                    No purchase records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
