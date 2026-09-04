import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Printer,
  Calendar,
  Filter,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import InvoicePrintModal from '../components/invoice/InvoicePrintModal';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [customerType, setCustomerType] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const fetchSales = async () => {
    setLoading(true);
    try {
      let query = `?search=${encodeURIComponent(search)}`;
      if (paymentStatus) query += `&paymentStatus=${paymentStatus}`;
      if (customerType) query += `&customerType=${customerType}`;

      const res = await api.get(`/sales${query}`);
      if (res.success) {
        setSales(res.data);
      }
    } catch (err) {
      console.error('Failed to load sales:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, [paymentStatus, customerType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSales();
  };

  const handleExport = () => {
    const exportData = sales.map((s) => ({
      'Invoice #': s.invoiceNumber,
      Date: formatDate(s.transactionDate),
      'Customer Name': s.customerName,
      'Customer Type': s.customerType,
      'Vehicle Number': s.vehicleNumber || '-',
      Subtotal: s.subtotal,
      Labour: s.labourTotal,
      Discount: s.discountTotal,
      GST: s.gstTotal,
      'Grand Total': s.grandTotal,
      'Paid Amount': s.paidAmount,
      'Balance Due': s.balanceAmount,
      Status: s.paymentStatus,
      'Gross Profit': s.grossProfit,
    }));
    exportToExcel(exportData, 'Sales_Invoices_Report');
  };

  const openPrint = (sale) => {
    setSelectedSale(sale);
    setPrintModalOpen(true);
  };

  // Summaries
  const totalSalesAmount = sales.reduce((sum, s) => sum + s.grandTotal, 0);
  const totalPaidAmount = sales.reduce((sum, s) => sum + s.paidAmount, 0);
  const totalBalanceAmount = sales.reduce((sum, s) => sum + s.balanceAmount, 0);
  const totalGrossProfit = sales.reduce((sum, s) => sum + s.grossProfit, 0);

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Sales / Invoices</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage tax invoices, payment collections, and pending balances.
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
            to="/sales/new"
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Invoice</span>
          </Link>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Total Billed ({sales.length})
          </span>
          <span className="text-xl font-bold text-gray-900 mt-1 block">{formatINR(totalSalesAmount)}</span>
        </div>
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Collected Paid
          </span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">{formatINR(totalPaidAmount)}</span>
        </div>
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Pending Due
          </span>
          <span className="text-xl font-bold text-amber-600 mt-1 block">{formatINR(totalBalanceAmount)}</span>
        </div>
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Gross Profit
          </span>
          <span className="text-xl font-bold text-blue-600 mt-1 block">{formatINR(totalGrossProfit)}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full flex items-center relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number, customer name, or vehicle number..."
            className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value)}
            className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
          >
            <option value="">All Customer Types</option>
            <option value="Customer">Retail Customers</option>
            <option value="Garage">Garage Customers</option>
          </select>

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
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Invoice #</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Customer / Garage</th>
                <th className="p-3.5">Vehicle</th>
                <th className="p-3.5 text-right">Bill Total</th>
                <th className="p-3.5 text-right">Paid</th>
                <th className="p-3.5 text-right">Pending</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sales.map((sale) => (
                <tr key={sale._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5 font-semibold text-blue-600 font-mono">{sale.invoiceNumber}</td>
                  <td className="p-3.5 text-gray-500">{formatDate(sale.transactionDate)}</td>
                  <td className="p-3.5">
                    <p className="font-semibold text-gray-900">{sale.customerName}</p>
                    <span className="text-[11px] text-gray-500">{sale.customerType}</span>
                  </td>
                  <td className="p-3.5 text-gray-600 font-mono">{sale.vehicleNumber || '-'}</td>
                  <td className="p-3.5 text-right font-bold text-gray-900 text-sm">{formatINR(sale.grandTotal)}</td>
                  <td className="p-3.5 text-right font-medium text-emerald-600">{formatINR(sale.paidAmount)}</td>
                  <td className="p-3.5 text-right font-medium text-amber-600">{formatINR(sale.balanceAmount)}</td>
                  <td className="p-3.5 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        sale.paymentStatus === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : sale.paymentStatus === 'PARTIAL'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {sale.paymentStatus === 'PAID' ? '● Paid' : sale.paymentStatus === 'PARTIAL' ? '● Partial' : '● Pending'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => openPrint(sale)}
                      className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                      title="Print / View Invoice"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {sales.length === 0 && !loading && (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-gray-400">
                    No sales invoices found matching the filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Print & PDF Modal */}
      <InvoicePrintModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        sale={selectedSale}
      />
    </div>
  );
}
