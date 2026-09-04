import React, { useState, useEffect } from 'react';
import { X, Check, CreditCard, AlertCircle } from 'lucide-react';
import { formatINR, formatDate } from '../../utils/formatters';
import api from '../../api/client';

export default function PaymentAllocationModal({ isOpen, onClose, onSuccess, partyType, partyId, partyName }) {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [unpaidDocs, setUnpaidDocs] = useState([]);
  const [allocations, setAllocations] = useState({}); // { [docId]: allocatedAmount }
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !partyId || !partyType) return;

    const fetchUnpaid = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/payments/unpaid-documents?partyType=${partyType}&partyId=${partyId}`);
        if (res.success) {
          setUnpaidDocs(res.data);
          const initialMap = {};
          res.data.forEach((doc) => {
            initialMap[doc._id] = 0;
          });
          setAllocations(initialMap);
        }
      } catch (err) {
        console.error('Failed to load unpaid documents:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUnpaid();
  }, [isOpen, partyType, partyId]);

  if (!isOpen) return null;

  const totalPayment = Number(amount) || 0;
  const totalAllocated = Object.values(allocations).reduce((sum, val) => sum + (Number(val) || 0), 0);
  const unallocatedAmount = Math.max(0, totalPayment - totalAllocated);

  const handleAutoAllocate = () => {
    let remainingToDistribute = totalPayment;
    const newAlloc = {};

    for (const doc of unpaidDocs) {
      const balance = doc.balanceAmount !== undefined ? doc.balanceAmount : doc.pendingAmount;
      if (remainingToDistribute <= 0) {
        newAlloc[doc._id] = 0;
      } else if (remainingToDistribute >= balance) {
        newAlloc[doc._id] = balance;
        remainingToDistribute -= balance;
      } else {
        newAlloc[doc._id] = remainingToDistribute;
        remainingToDistribute = 0;
      }
    }

    setAllocations(newAlloc);
  };

  const handleCustomAllocChange = (docId, val) => {
    const numVal = Math.max(0, Number(val) || 0);
    setAllocations((prev) => ({
      ...prev,
      [docId]: numVal,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!totalPayment || totalPayment <= 0) {
      alert('Please enter a valid payment amount');
      return;
    }

    setSubmitting(true);
    try {
      const allocationArray = [];
      for (const doc of unpaidDocs) {
        const allocatedVal = Number(allocations[doc._id]) || 0;
        if (allocatedVal > 0) {
          allocationArray.push({
            documentType: partyType === 'Supplier' ? 'Purchase' : 'Sale',
            documentId: doc._id,
            documentNumber: doc.invoiceNumber || doc.purchaseNumber,
            allocatedAmount: allocatedVal,
          });
        }
      }

      const res = await api.post('/payments', {
        partyType,
        partyId,
        partyName,
        amount: totalPayment,
        paymentMethod,
        referenceNumber,
        allocations: allocationArray,
        notes,
      });

      if (res.success) {
        onClose();
        if (onSuccess) onSuccess();
      }
    } catch (err) {
      alert(err.message || 'Payment allocation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white border border-gray-200 w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-white">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100 text-blue-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Record & Allocate Payment</h2>
              <p className="text-xs text-gray-500">
                Party: <span className="text-gray-900 font-semibold">{partyName}</span> ({partyType})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Payment Amount and Method */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Payment Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 10000"
                className="w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-600 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Payment Method *</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-600"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI / GPay / QR</option>
                <option value="CARD">Debit / Credit Card</option>
                <option value="BANK">Bank Transfer (NEFT/RTGS)</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Reference / Tx ID</label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="UPI Ref or Cheque #"
                className="w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Allocation summary banner */}
          <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-gray-500">Total Entered: </span>
              <span className="font-bold text-gray-900 text-sm">{formatINR(totalPayment)}</span>
            </div>
            <div>
              <span className="text-gray-500">Allocated to Bills: </span>
              <span className="font-bold text-emerald-600 text-sm">{formatINR(totalAllocated)}</span>
            </div>
            <div>
              <span className="text-gray-500">Advance / Excess: </span>
              <span className="font-bold text-amber-600 text-sm">{formatINR(unallocatedAmount)}</span>
            </div>
            <button
              type="button"
              onClick={handleAutoAllocate}
              className="px-3 py-1.5 rounded-md bg-white border border-gray-300 hover:bg-gray-50 text-blue-600 font-medium text-xs shadow-sm transition-colors"
            >
              Auto-Distribute
            </button>
          </div>

          {/* Unpaid invoices table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Unpaid {partyType === 'Supplier' ? 'Purchases' : 'Invoices'} ({unpaidDocs.length})
              </label>
              <span className="text-[11px] text-gray-500">Enter amount to settle partially or fully</span>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
                  <tr>
                    <th className="p-3">Reference #</th>
                    <th className="p-3">Date</th>
                    <th className="p-3 text-right">Bill Total</th>
                    <th className="p-3 text-right">Due Balance</th>
                    <th className="p-3 text-right w-36">Allocate (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {unpaidDocs.map((doc) => {
                    const due = doc.balanceAmount !== undefined ? doc.balanceAmount : doc.pendingAmount;
                    const allocated = allocations[doc._id] || 0;
                    return (
                      <tr key={doc._id} className="hover:bg-slate-50/70">
                        <td className="p-3 font-semibold text-blue-600 font-mono">
                          {doc.invoiceNumber || doc.purchaseNumber}
                        </td>
                        <td className="p-3 text-gray-500">{formatDate(doc.transactionDate)}</td>
                        <td className="p-3 text-right text-gray-700">{formatINR(doc.grandTotal)}</td>
                        <td className="p-3 text-right font-bold text-amber-600">{formatINR(due)}</td>
                        <td className="p-3 text-right">
                          <input
                            type="number"
                            min="0"
                            max={due}
                            value={allocated || ''}
                            onChange={(e) => handleCustomAllocChange(doc._id, e.target.value)}
                            placeholder="0"
                            className="w-28 text-right bg-white border border-gray-300 rounded-md px-2 py-1 text-xs text-gray-900 focus:outline-none focus:border-blue-600 font-semibold"
                          />
                        </td>
                      </tr>
                    );
                  })}
                  {unpaidDocs.length === 0 && (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-gray-400">
                        No pending unpaid documents. Payment will be treated as an advance credit.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Notes / Memo</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cleared pending invoice balance"
              className="w-full bg-white border border-gray-300 rounded-lg px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-gray-200 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium shadow-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-sm transition-colors disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Confirm Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
