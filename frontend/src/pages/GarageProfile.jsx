import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Warehouse,
  CreditCard,
  Download,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import PaymentAllocationModal from '../components/payment/PaymentAllocationModal';

export default function GarageProfile() {
  const { id } = useParams();
  const [garage, setGarage] = useState(null);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Ledger'); // 'Ledger' | 'Invoices' | 'Payments'

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchGarageData = async () => {
    setLoading(true);
    try {
      const [garRes, ledRes] = await Promise.all([
        api.get(`/garages/${id}`),
        api.get(`/garages/${id}/ledger?startDate=${startDate}&endDate=${endDate}`),
      ]);
      if (garRes.success) setGarage(garRes.data);
      if (ledRes.success) setLedgerEntries(ledRes.data);
    } catch (err) {
      console.error('Failed to load garage profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGarageData();
  }, [id, startDate, endDate]);

  const handleExportLedger = () => {
    const data = ledgerEntries.map((entry) => ({
      Date: formatDate(entry.transactionDate),
      Type: entry.entryType,
      Reference: entry.referenceNumber,
      'Debit (Invoiced)': entry.debit > 0 ? entry.debit : 0,
      'Credit (Paid)': entry.credit > 0 ? entry.credit : 0,
      'Running Balance': entry.runningBalance,
      Notes: entry.notes || '-',
    }));
    exportToExcel(data, `${garage?.garageName || 'Garage'}_Ledger_Statement`);
  };

  if (loading && !garage) {
    return <div className="py-20 text-center text-gray-500 text-sm">Loading garage ledger...</div>;
  }

  if (!garage) {
    return <div className="py-20 text-center text-red-600 text-sm">Garage not found</div>;
  }

  const isOverCredit = garage.totalPending > garage.creditLimit;
  const invoiceEntries = ledgerEntries.filter((e) => e.entryType === 'SALE');
  const paymentEntries = ledgerEntries.filter((e) => e.entryType === 'PAYMENT');

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/garages"
            className="p-2 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-gray-900 shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">{garage.garageName}</h1>
              {isOverCredit && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 flex items-center">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Over Credit Limit
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">
              {garage.ownerName} • {garage.phone} • GSTIN: {garage.gstin || 'Unregistered'}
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
            <span>Receive Payment</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Total Sales</span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">{formatINR(garage.totalSales)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Total invoiced goods</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Total Paid</span>
          <span className="text-2xl font-bold text-emerald-600 mt-2 block">{formatINR(garage.totalPaid)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Verified payments</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Outstanding</span>
          <span className={`text-2xl font-bold mt-2 block ${isOverCredit ? 'text-red-600' : 'text-amber-600'}`}>
            {formatINR(garage.totalPending)}
          </span>
          <span className="text-[11px] text-gray-500 block mt-1">Current trade debt</span>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Credit Limit</span>
          <span className="text-2xl font-bold text-gray-900 mt-2 block">{formatINR(garage.creditLimit)}</span>
          <span className="text-[11px] text-gray-500 block mt-1">Terms: {garage.paymentTerms}</span>
        </div>
      </div>

      {/* Statement & Ledger */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="flex border-b border-gray-200 px-4 bg-gray-50/60">
          {['Ledger', 'Invoices', 'Payments'].map((tab) => (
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
                <span className="text-gray-500 font-medium">B2B Trade running ledger transactions:</span>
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
                      <th className="p-3 text-right">Debit (Sale)</th>
                      <th className="p-3 text-right">Credit (Payment)</th>
                      <th className="p-3 text-right">Running Balance</th>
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
                              entry.entryType === 'SALE'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : entry.entryType === 'PAYMENT'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {entry.entryType}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-gray-900">{entry.referenceNumber}</td>
                        <td className="p-3 text-right text-gray-700 font-sans">
                          {entry.debit > 0 ? formatINR(entry.debit) : '-'}
                        </td>
                        <td className="p-3 text-right text-emerald-600 font-sans">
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
                          No ledger transactions recorded for this garage.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'Invoices' && (
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Invoice #</th>
                    <th className="p-3 text-right">Debit Amount</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoiceEntries.map((inv) => (
                    <tr key={inv._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 text-gray-600">{formatDate(inv.transactionDate)}</td>
                      <td className="p-3 font-semibold text-blue-600 font-mono">{inv.referenceNumber}</td>
                      <td className="p-3 text-right font-bold text-gray-900">{formatINR(inv.debit)}</td>
                      <td className="p-3 text-gray-500">{inv.notes || '-'}</td>
                    </tr>
                  ))}
                  {invoiceEntries.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-8 text-center text-gray-400">
                        No invoices recorded.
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
                    <th className="p-3">Receipt / Ref #</th>
                    <th className="p-3 text-right">Credit Amount</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paymentEntries.map((pm) => (
                    <tr key={pm._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 text-gray-600">{formatDate(pm.transactionDate)}</td>
                      <td className="p-3 font-semibold text-emerald-600 font-mono">{pm.referenceNumber}</td>
                      <td className="p-3 text-right font-bold text-emerald-600">{formatINR(pm.credit)}</td>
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
        onSuccess={() => fetchGarageData()}
        partyType="Garage"
        partyId={garage._id}
        partyName={garage.garageName}
      />
    </div>
  );
}
