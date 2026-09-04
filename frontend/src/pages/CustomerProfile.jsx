import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Download,
  Receipt,
  Car,
  Phone,
  Clock,
  Calendar,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import PaymentAllocationModal from '../components/payment/PaymentAllocationModal';

export default function CustomerProfile() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Ledger'); // 'Overview' | 'Ledger' | 'Vehicles'

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchCustomerData = async () => {
    setLoading(true);
    try {
      const [custRes, ledRes] = await Promise.all([
        api.get(`/customers/${id}`),
        api.get(`/customers/${id}/ledger?startDate=${startDate}&endDate=${endDate}`),
      ]);
      if (custRes.success) setCustomer(custRes.data);
      if (ledRes.success) setLedgerEntries(ledRes.data);
    } catch (err) {
      console.error('Failed to load customer profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerData();
  }, [id, startDate, endDate]);

  const handleExportLedger = () => {
    const data = ledgerEntries.map((entry) => ({
      Date: formatDate(entry.transactionDate),
      Type: entry.entryType,
      Reference: entry.referenceNumber,
      'Debit (Sales)': entry.debit > 0 ? entry.debit : 0,
      'Credit (Paid)': entry.credit > 0 ? entry.credit : 0,
      'Running Balance': entry.runningBalance,
      Notes: entry.notes || '-',
    }));
    exportToExcel(data, `${customer?.name || 'Customer'}_Ledger`);
  };

  if (loading && !customer) {
    return (
      <div className="py-20 text-center text-gray-500 text-sm">
        Loading customer statement...
      </div>
    );
  }

  if (!customer) {
    return <div className="py-20 text-center text-red-600 text-sm">Customer not found</div>;
  }

  const invoiceEntries = ledgerEntries.filter((e) => e.entryType === 'SALE');
  const paymentEntries = ledgerEntries.filter((e) => e.entryType === 'PAYMENT');

  return (
    <div className="space-y-6">
      {/* Top Bar with Back Link and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/customers"
            className="p-2 rounded-lg bg-white border border-gray-200 text-gray-500 hover:text-gray-900 shadow-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">{customer.name}</h1>
            <p className="text-xs text-gray-500">Retail Customer Profile</p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExportLedger}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-700 text-xs font-medium border border-gray-300 shadow-sm transition-colors"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>Export Ledger</span>
          </button>
          <button
            onClick={() => setPaymentModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Profile Header Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Customer Basic Info Card */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm space-y-2">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Customer Info
          </h2>
          <p className="font-bold text-base text-gray-900">{customer.name}</p>
          <p className="text-xs text-gray-600">Mobile: {customer.phone || 'N/A'}</p>
          {customer.whatsapp && (
            <p className="text-xs text-emerald-600">WA: {customer.whatsapp}</p>
          )}
          <p className="text-xs text-gray-500">{customer.address || 'Surat, Gujarat'}</p>
        </div>

        {/* 3 Metrics Cards */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Sales</span>
          <div className="mt-2">
            <span className="text-2xl font-bold text-gray-900">{formatINR(customer.totalSales)}</span>
            <span className="text-[11px] text-gray-500 block mt-1">Invoices count: {invoiceEntries.length}</span>
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Paid</span>
          <div className="mt-2">
            <span className="text-2xl font-bold text-emerald-600">{formatINR(customer.totalPaid)}</span>
            <span className="text-[11px] text-gray-500 block mt-1">Payments count: {paymentEntries.length}</span>
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Pending Balance</span>
          <div className="mt-2">
            <span
              className={`text-2xl font-bold ${
                customer.totalPending > 0 ? 'text-amber-600' : 'text-gray-900'
              }`}
            >
              {formatINR(customer.totalPending)}
            </span>
            <span className="text-[11px] text-gray-500 block mt-1">
              {customer.totalPending > 0 ? 'Payment due' : 'Settled'}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="flex border-b border-gray-200 px-4 bg-gray-50/60">
          {['Ledger', 'Invoices', 'Payments', 'Vehicles'].map((tab) => (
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

        {/* Tab Content */}
        <div className="p-4">
          {activeTab === 'Ledger' && (
            <div className="space-y-4">
              {/* Date Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-gray-500 font-medium">Running account ledger entries:</span>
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
                      <th className="p-3 text-right">Debit (₹)</th>
                      <th className="p-3 text-right">Credit (₹)</th>
                      <th className="p-3 text-right">Balance (₹)</th>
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
                          No ledger entries recorded.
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
                    <th className="p-3 text-right">Total Amount</th>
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
                    <th className="p-3 text-right">Amount Received</th>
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

          {activeTab === 'Vehicles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {customer.vehicles?.map((v, i) => (
                <div key={i} className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-1">
                  <div className="flex items-center space-x-2 text-blue-600">
                    <Car className="w-4 h-4" />
                    <span className="font-mono font-bold text-sm text-gray-900">{v.vehicleNumber}</span>
                  </div>
                  <p className="text-xs text-gray-600">
                    {v.brand} {v.model} ({v.variant || 'Standard'})
                  </p>
                </div>
              ))}
              {(!customer.vehicles || customer.vehicles.length === 0) && (
                <div className="col-span-3 py-8 text-center text-gray-400 text-xs">
                  No vehicles registered for this customer.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Payment Allocation Modal */}
      <PaymentAllocationModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        onSuccess={() => fetchCustomerData()}
        partyType="Customer"
        partyId={customer._id}
        partyName={customer.name}
      />
    </div>
  );
}
