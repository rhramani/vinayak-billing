import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Truck,
  CreditCard,
  Download,
  ArrowLeft,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import PaymentAllocationModal from '../components/payment/PaymentAllocationModal';

export default function SupplierProfile() {
  const { id } = useParams();
  const [supplier, setSupplier] = useState(null);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Ledger'); // 'Ledger' | 'Purchases' | 'Payments'

  // Filter
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchSupplierData = async () => {
    setLoading(true);
    try {
      const [supRes, ledRes] = await Promise.all([
        api.get(`/suppliers/${id}`),
        api.get(`/suppliers/${id}/ledger?startDate=${startDate}&endDate=${endDate}`),
      ]);
      if (supRes.success) setSupplier(supRes.data);
      if (ledRes.success) setLedgerEntries(ledRes.data);
    } catch (err) {
      console.error('Failed to load supplier profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSupplierData();
  }, [id, startDate, endDate]);

  const handleExportLedger = () => {
    const data = ledgerEntries.map((entry) => ({
      Date: formatDate(entry.transactionDate),
      Type: entry.entryType,
      Reference: entry.referenceNumber,
      'Debit (Payment Made)': entry.debit > 0 ? entry.debit : 0,
      'Credit (Purchase Bill)': entry.credit > 0 ? entry.credit : 0,
      'Payable Balance': entry.runningBalance,
      Notes: entry.notes || '-',
    }));
    exportToExcel(data, `${supplier?.companyName || 'Supplier'}_Ledger_Statement`);
  };

  if (loading && !supplier) {
    return <div className="py-20 text-center text-gray-500 text-sm">Loading supplier ledger...</div>;
  }

  if (!supplier) {
    return <div className="py-20 text-center text-red-600 text-sm">Supplier not found</div>;
  }

  const purchaseEntries = ledgerEntries.filter((e) => e.entryType === 'PURCHASE');
  const paymentEntries = ledgerEntries.filter((e) => e.entryType === 'PAYMENT');

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/suppliers"
            className="p-2 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-gray-900 shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">{supplier.companyName}</h1>
            <p className="text-xs text-gray-500">
              Contact: {supplier.supplierName} • {supplier.phone} • GSTIN: {supplier.gstin || 'Unregistered'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExportLedger}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium border border-gray-300 shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export Statement</span>
          </button>
          <button
            onClick={() => setPaymentModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay Supplier</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Total Purchase
          </span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">{formatINR(supplier.totalPurchases)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Wholesale inventory bills</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Total Paid
          </span>
          <span className="text-2xl font-bold text-emerald-600 mt-2 block">{formatINR(supplier.totalPaid)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Bank, UPI & Cheques</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Pending
          </span>
          <span
            className={`text-2xl font-bold mt-2 block ${supplier.totalPending > 0 ? 'text-amber-600' : 'text-gray-900'}`}
          >
            {formatINR(supplier.totalPending)}
          </span>
          <span className="text-[11px] text-gray-500 block mt-1">Payable balance</span>
        </div>
      </div>

      {/* Supplier Ledger */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="flex border-b border-gray-200 px-4 bg-gray-50/60">
          {['Ledger', 'Purchases', 'Payments'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-4 text-xs font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeTab === 'Ledger' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-gray-500 font-medium">Wholesale supplier running ledger transactions:</span>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600">From:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-white border border-gray-300 rounded-md px-2 py-1 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                  <span className="text-gray-600">To:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-white border border-gray-300 rounded-md px-2 py-1 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Reference #</th>
                      <th className="p-3 text-right">Debit (Payment)</th>
                      <th className="p-3 text-right">Credit (Bill)</th>
                      <th className="p-3 text-right">Payable Balance</th>
                      <th className="p-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-mono">
                    {ledgerEntries.map((entry) => (
                      <tr key={entry._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 text-gray-600 font-sans">{formatDate(entry.transactionDate)}</td>
                        <td className="p-3 font-sans">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                              entry.entryType === 'PURCHASE'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : entry.entryType === 'PAYMENT'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {entry.entryType}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-gray-900">{entry.referenceNumber}</td>
                        <td className="p-3 text-right font-medium text-emerald-600 font-sans">
                          {entry.debit > 0 ? formatINR(entry.debit) : '-'}
                        </td>
                        <td className="p-3 text-right font-medium text-gray-700 font-sans">
                          {entry.credit > 0 ? formatINR(entry.credit) : '-'}
                        </td>
                        <td className="p-3 text-right font-bold text-gray-900 font-sans">
                          {formatINR(entry.runningBalance)}
                        </td>
                        <td className="p-3 text-gray-500 font-sans">{entry.notes || '-'}</td>
                      </tr>
                    ))}
                    {ledgerEntries.length === 0 && (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-gray-400 font-sans">
                          No ledger transactions recorded for this supplier.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'Purchases' && (
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Bill / Ref #</th>
                    <th className="p-3 text-right">Credit Bill Total</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purchaseEntries.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 text-gray-600">{formatDate(p.transactionDate)}</td>
                      <td className="p-3 font-semibold text-purple-700 font-mono">{p.referenceNumber}</td>
                      <td className="p-3 text-right font-bold text-gray-900">{formatINR(p.credit)}</td>
                      <td className="p-3 text-gray-500">{p.notes || '-'}</td>
                    </tr>
                  ))}
                  {purchaseEntries.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-8 text-center text-gray-400">
                        No purchase bills recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'Payments' && (
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Voucher / Ref #</th>
                    <th className="p-3 text-right">Amount Paid</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paymentEntries.map((pm) => (
                    <tr key={pm._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 text-gray-600">{formatDate(pm.transactionDate)}</td>
                      <td className="p-3 font-semibold text-emerald-600 font-mono">{pm.referenceNumber}</td>
                      <td className="p-3 text-right font-bold text-emerald-600">{formatINR(pm.debit)}</td>
                      <td className="p-3 text-gray-500">{pm.notes || '-'}</td>
                    </tr>
                  ))}
                  {paymentEntries.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-8 text-center text-gray-400">
                        No payments recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Payment Allocation Modal */}
      <PaymentAllocationModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        onSuccess={() => fetchSupplierData()}
        partyType="Supplier"
        partyId={supplier._id}
        partyName={supplier.companyName}
      />
    </div>
  );
}
