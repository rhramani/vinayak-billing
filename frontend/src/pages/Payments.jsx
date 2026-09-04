import React, { useState, useEffect } from 'react';
import { CreditCard, Plus, Search, Filter, Download, ArrowUpRight, ArrowDownRight, X } from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';
import PaymentAllocationModal from '../components/payment/PaymentAllocationModal';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'Customer' | 'Garage' | 'Supplier'
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  // Quick party selector modal for new payment
  const [parties, setParties] = useState([]);
  const [selectedPartyType, setSelectedPartyType] = useState('Customer');
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [selectedPartyName, setSelectedPartyName] = useState('');
  const [selectorModalOpen, setSelectorModalOpen] = useState(false);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      let query = '';
      if (activeTab !== 'ALL') query += `?partyType=${activeTab}`;
      if (paymentMethod) query += `${query ? '&' : '?'}paymentMethod=${paymentMethod}`;

      const res = await api.get(`/payments${query}`);
      if (res.success) setPayments(res.data);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [activeTab, paymentMethod]);

  const loadParties = async (type) => {
    try {
      if (type === 'Customer') {
        const res = await api.get('/customers');
        if (res.success) setParties(res.data.map((c) => ({ _id: c._id, name: c.name, pending: c.totalPending })));
      } else if (type === 'Garage') {
        const res = await api.get('/garages');
        if (res.success) setParties(res.data.map((g) => ({ _id: g._id, name: g.garageName, pending: g.totalPending })));
      } else if (type === 'Supplier') {
        const res = await api.get('/suppliers');
        if (res.success) setParties(res.data.map((s) => ({ _id: s._id, name: s.companyName, pending: s.totalPending })));
      }
    } catch (err) {
      console.error('Failed to load parties:', err);
    }
  };

  const openPartySelector = async (type) => {
    setSelectedPartyType(type);
    await loadParties(type);
    setSelectedPartyId('');
    setSelectedPartyName('');
    setSelectorModalOpen(true);
  };

  const handlePartySelected = () => {
    if (!selectedPartyId) {
      alert('Please choose a party');
      return;
    }
    const found = parties.find((p) => p._id === selectedPartyId);
    setSelectedPartyName(found ? found.name : '');
    setSelectorModalOpen(false);
    setPaymentModalOpen(true);
  };

  const handleExport = () => {
    const data = payments.map((p) => ({
      'Payment #': p.paymentNumber,
      Date: formatDate(p.paymentDate),
      'Party Type': p.partyType,
      'Party Name': p.partyName,
      Amount: p.amount,
      Method: p.paymentMethod,
      'Reference / UTR': p.referenceNumber || '-',
      'Is Advance': p.isAdvance ? 'Yes' : 'No',
      Notes: p.notes || '-',
    }));
    exportToExcel(data, 'Payments_Master_Report');
  };

  const totalInflow = payments
    .filter((p) => p.partyType === 'Customer' || p.partyType === 'Garage')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalOutflow = payments
    .filter((p) => p.partyType === 'Supplier')
    .reduce((sum, p) => sum + p.amount, 0);

  // Method totals
  const cashTotal = payments.filter((p) => p.paymentMethod === 'CASH').reduce((sum, p) => sum + p.amount, 0);
  const upiTotal = payments.filter((p) => p.paymentMethod === 'UPI').reduce((sum, p) => sum + p.amount, 0);
  const cardTotal = payments.filter((p) => p.paymentMethod === 'CARD').reduce((sum, p) => sum + p.amount, 0);
  const bankTotal = payments.filter((p) => p.paymentMethod === 'BANK').reduce((sum, p) => sum + p.amount, 0);
  const chequeTotal = payments.filter((p) => p.paymentMethod === 'CHEQUE').reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Payments & Receipts</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Customer collections, supplier disbursements, and settlement allocations.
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
          <button
            onClick={() => openPartySelector('Customer')}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Receipt</span>
          </button>
          <button
            onClick={() => openPartySelector('Supplier')}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Pay Supplier</span>
          </button>
        </div>
      </div>

      {/* Section 18: Clean Payment Mode Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Customer & Garage (Inflow)
          </span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">{formatINR(totalInflow)}</span>
        </div>

        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Supplier Payouts (Outflow)
          </span>
          <span className="text-xl font-bold text-gray-900 mt-1 block">{formatINR(totalOutflow)}</span>
        </div>

        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Cash Received
          </span>
          <span className="text-xl font-bold text-gray-900 mt-1 block">{formatINR(cashTotal)}</span>
        </div>

        <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">
            Digital (UPI + Bank + POS)
          </span>
          <span className="text-xl font-bold text-blue-600 mt-1 block">{formatINR(upiTotal + cardTotal + bankTotal + chequeTotal)}</span>
        </div>
      </div>

      {/* Tabs & Payment Method Filter */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
          {[
            { id: 'ALL', label: 'All Transactions' },
            { id: 'Customer', label: 'Retail' },
            { id: 'Garage', label: 'Garages' },
            { id: 'Supplier', label: 'Suppliers' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
        >
          <option value="">All Payment Modes</option>
          <option value="CASH">Cash</option>
          <option value="UPI">UPI / QR</option>
          <option value="CARD">Card (POS)</option>
          <option value="BANK">Bank Transfer</option>
          <option value="CHEQUE">Cheque</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Payment #</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Party Type</th>
                <th className="p-3.5">Party Name</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Ref / UTR #</th>
                <th className="p-3.5 text-right">Amount</th>
                <th className="p-3.5">Allocated Bills</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map((p) => {
                const isOutflow = p.partyType === 'Supplier';
                return (
                  <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-semibold text-blue-600 font-mono">{p.paymentNumber}</td>
                    <td className="p-3.5 text-gray-500">{formatDate(p.paymentDate)}</td>
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          isOutflow
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : p.partyType === 'Garage'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {p.partyType}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-gray-900">{p.partyName}</td>
                    <td className="p-3.5">
                      <span className="font-semibold text-gray-700">{p.paymentMethod}</span>
                    </td>
                    <td className="p-3.5 text-gray-500 font-mono">{p.referenceNumber || '-'}</td>
                    <td
                      className={`p-3.5 text-right font-bold text-sm ${
                        isOutflow ? 'text-gray-900' : 'text-emerald-600'
                      }`}
                    >
                      {formatINR(p.amount)}
                    </td>
                    <td className="p-3.5 text-gray-600">
                      {p.allocations?.map((a, i) => (
                        <span key={i} className="inline-block bg-gray-100 px-1.5 py-0.5 rounded text-[11px] mr-1 mb-0.5">
                          {a.documentNumber}: {formatINR(a.allocatedAmount)}
                        </span>
                      ))}
                      {(!p.allocations || p.allocations.length === 0) && (
                        <span className="text-gray-400 italic">Unallocated Advance</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {payments.length === 0 && !loading && (
                <tr>
                  <td colSpan="8" className="p-12 text-center text-gray-400">
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Select Party Dialog */}
      {selectorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 w-full max-w-md rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3">
              <h2 className="text-base font-bold text-gray-900">
                Record Payment — Select {selectedPartyType}
              </h2>
              <button
                onClick={() => setSelectorModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1.5">
                  Select {selectedPartyType}:
                </label>
                <select
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                >
                  <option value="">-- Choose {selectedPartyType} --</option>
                  {parties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} {p.pending > 0 ? `(Pending: ${formatINR(p.pending)})` : '(Clear)'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex justify-end space-x-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectorModalOpen(false)}
                  className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium shadow-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePartySelected}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-sm transition-colors"
                >
                  Continue to Allocation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Allocation Modal */}
      <PaymentAllocationModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        onSuccess={() => fetchPayments()}
        partyType={selectedPartyType}
        partyId={selectedPartyId}
        partyName={selectedPartyName}
      />
    </div>
  );
}
