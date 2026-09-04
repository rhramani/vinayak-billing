import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Plus, Trash2, CheckCircle, Truck, Calendar } from 'lucide-react';
import api from '../api/client';
import { formatINR, toInputDateFormat } from '../utils/formatters';

export default function NewPurchase() {
  const navigate = useNavigate();
  const [transactionDate, setTransactionDate] = useState(toInputDateFormat(new Date()));
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);

  const [supplierId, setSupplierId] = useState('');
  const [supplierBillNumber, setSupplierBillNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState([
    {
      product: '',
      quantity: 1,
      purchaseRate: 0,
      gstPercent: 18,
    },
  ]);

  const [discount, setDiscount] = useState(0);
  const [otherCharges, setOtherCharges] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('BANK');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [supRes, prodRes] = await Promise.all([api.get('/suppliers'), api.get('/products')]);
        if (supRes.success) setSuppliers(supRes.data);
        if (prodRes.success) setProducts(prodRes.data);
      } catch (err) {
        console.error('Failed to load suppliers/products:', err);
      }
    };
    loadData();
  }, []);

  const handleProductSelect = (index, productId) => {
    const prod = products.find((p) => p._id === productId);
    if (!prod) return;

    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      product: prod._id,
      purchaseRate: prod.purchasePrice || 0,
      gstPercent: prod.gstPercent || 18,
    };
    setItems(newItems);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addItemRow = () => {
    setItems([...items, { product: '', quantity: 1, purchaseRate: 0, gstPercent: 18 }]);
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  // Calculations
  let subtotal = 0;
  let totalGst = 0;
  const processedRows = items.map((it) => {
    const qty = Number(it.quantity) || 1;
    const rate = Number(it.purchaseRate) || 0;
    const gstPct = Number(it.gstPercent) || 0;

    const base = qty * rate;
    const gst = base * (gstPct / 100);
    const lineTotal = base + gst;

    subtotal += base;
    totalGst += gst;

    return { ...it, lineTotal };
  });

  const grandTotal = subtotal - Number(discount || 0) + totalGst + Number(otherCharges || 0);
  const pendingAmount = Math.max(0, grandTotal - Number(paidAmount || 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supplierId) {
      alert('Please choose a wholesale supplier');
      return;
    }

    const validItems = items.filter((it) => it.product);
    if (validItems.length === 0) {
      alert('Please add at least one product item');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        transactionDate,
        supplierId,
        supplierBillNumber,
        items: validItems,
        discount: Number(discount || 0),
        otherCharges: Number(otherCharges || 0),
        paidAmount: Number(paidAmount || 0),
        paymentMethod,
        notes,
      };

      const res = await api.post('/purchases', payload);
      if (res.success) {
        navigate('/purchases');
      }
    } catch (err) {
      alert(err.message || 'Failed to save purchase bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Record Purchase Entry</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Log inventory restock from wholesale suppliers and create payables in supplier ledger
          </p>
        </div>
      </div>

      {/* Header Box */}
      <div className="bg-white border border-gray-200 p-5 rounded-2xl shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Supplier / Vendor*</label>
          <select
            required
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
          >
            <option value="">-- Select Wholesale Supplier --</option>
            {suppliers.map((s) => (
              <option key={s._id} value={s._id}>
                {s.companyName} (Payable: {formatINR(s.totalPending)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Supplier Invoice / Bill #</label>
          <input
            type="text"
            value={supplierBillNumber}
            onChange={(e) => setSupplierBillNumber(e.target.value)}
            placeholder="e.g. NIPP-8912"
            className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Purchase Bill Date (IST)*</label>
          <input
            type="date"
            required
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
            className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Product Items Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
          <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">Purchase Line Items</span>
          <span className="text-[11px] text-gray-500">Stock counts increment automatically on save</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="p-3 w-80 font-semibold">Product</th>
                <th className="p-3 text-center w-28 font-semibold">Quantity</th>
                <th className="p-3 text-right w-36 font-semibold">Purchase Rate (₹)</th>
                <th className="p-3 text-center w-28 font-semibold">GST %</th>
                <th className="p-3 text-right w-36 font-semibold">Total Amount</th>
                <th className="p-3 text-center w-12 font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((row, idx) => {
                const proc = processedRows[idx];
                return (
                  <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-2.5">
                      <select
                        required
                        value={row.product}
                        onChange={(e) => handleProductSelect(idx, e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">-- Choose Product to Restock --</option>
                        {products.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} [{p.sku}]
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-2.5 text-center">
                      <input
                        type="number"
                        min="1"
                        required
                        value={row.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                        className="w-20 text-center bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>

                    <td className="p-2.5 text-right">
                      <input
                        type="number"
                        min="0"
                        required
                        value={row.purchaseRate}
                        onChange={(e) => handleItemChange(idx, 'purchaseRate', e.target.value)}
                        className="w-28 text-right bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </td>

                    <td className="p-2.5 text-center">
                      <select
                        value={row.gstPercent}
                        onChange={(e) => handleItemChange(idx, 'gstPercent', e.target.value)}
                        className="bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="0">0%</option>
                        <option value="5">5%</option>
                        <option value="12">12%</option>
                        <option value="18">18%</option>
                        <option value="28">28%</option>
                      </select>
                    </td>

                    <td className="p-2.5 text-right font-bold text-gray-900 text-sm">
                      {formatINR(proc.lineTotal)}
                    </td>

                    <td className="p-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        disabled={items.length <= 1}
                        className="text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-slate-50 border-t border-gray-200">
          <button
            type="button"
            onClick={addItemRow}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>Add Product Row</span>
          </button>
        </div>
      </div>

      {/* Totals & Payment Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 p-5 rounded-2xl shadow-sm space-y-4">
          <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider">Payment & Terms</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Paid Upfront (₹)</label>
              <input
                type="number"
                min="0"
                max={grandTotal}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-emerald-700 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="BANK">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Notes / Instructions</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via Transport, verified bill"
              className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-xs">
            <span className="text-gray-500 font-medium">Supplier Payable Balance Created:</span>
            <span className={`font-bold text-sm ${pendingAmount > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {formatINR(pendingAmount)}
            </span>
          </div>
        </div>

        {/* Bill Summary */}
        <div className="bg-white border border-gray-200 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="space-y-3 text-xs">
            <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">Purchase Summary</h2>
            <div className="flex justify-between text-gray-600">
              <span>Items Total:</span>
              <span className="text-gray-900 font-semibold">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>GST Input Tax:</span>
              <span className="text-gray-900 font-semibold">+{formatINR(totalGst)}</span>
            </div>
            <div className="border-t border-gray-200 pt-3 flex justify-between items-baseline text-base font-bold text-gray-900">
              <span>Total Bill Payable:</span>
              <span className="text-xl text-blue-600 font-bold">{formatINR(grandTotal)}</span>
            </div>
          </div>

          <div className="pt-6">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-sm transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{submitting ? 'Recording Purchase...' : 'Confirm & Save Purchase Bill'}</span>
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
