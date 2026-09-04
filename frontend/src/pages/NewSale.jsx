import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Receipt,
  User,
  Warehouse,
  TrendingUp,
  Printer,
  Save,
} from 'lucide-react';
import api from '../api/client';
import { formatINR, toInputDateFormat } from '../utils/formatters';
import InvoicePrintModal from '../components/invoice/InvoicePrintModal';

export default function NewSale() {
  const navigate = useNavigate();
  const [transactionDate, setTransactionDate] = useState(toInputDateFormat(new Date()));
  const [customerType, setCustomerType] = useState('Customer'); // 'Customer' | 'Garage'
  const [customers, setCustomers] = useState([]);
  const [garages, setGarages] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [notes, setNotes] = useState('');

  // Items table
  const [items, setItems] = useState([
    {
      product: '',
      sku: '',
      name: '',
      quantity: 1,
      purchasePrice: 0,
      sellingPrice: 0,
      labour: 0,
      discount: 0,
      otherCost: 0,
      gstPercent: 18,
    },
  ]);

  // Invoice-level adjustments
  const [invoiceDiscount, setInvoiceDiscount] = useState(0);
  const [invoiceLabour, setInvoiceLabour] = useState(0);
  const [otherCharges, setOtherCharges] = useState(0);

  // Payment section
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [referenceNumber, setReferenceNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [createdSale, setCreatedSale] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [custRes, garRes, prodRes] = await Promise.all([
          api.get('/customers'),
          api.get('/garages'),
          api.get('/products'),
        ]);
        if (custRes.success) setCustomers(custRes.data);
        if (garRes.success) setGarages(garRes.data);
        if (prodRes.success) setProducts(prodRes.data);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    };
    loadInitialData();
  }, []);

  const handlePartyChange = (id) => {
    setSelectedPartyId(id);
    if (customerType === 'Customer') {
      const c = customers.find((cust) => cust._id === id);
      if (c && c.vehicles && c.vehicles.length > 0) {
        setVehicleNumber(c.vehicles[0].vehicleNumber || '');
        setVehicleBrand(c.vehicles[0].brand || '');
        setVehicleModel(c.vehicles[0].model || '');
      }
    }
  };

  const handleProductSelect = (index, productId) => {
    const prod = products.find((p) => p._id === productId);
    if (!prod) return;

    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      product: prod._id,
      sku: prod.sku,
      name: prod.name,
      purchasePrice: prod.purchasePrice,
      sellingPrice: prod.sellingPrice,
      labour: prod.labourPrice || 0,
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
    setItems([
      ...items,
      {
        product: '',
        sku: '',
        name: '',
        quantity: 1,
        purchasePrice: 0,
        sellingPrice: 0,
        labour: 0,
        discount: 0,
        otherCost: 0,
        gstPercent: 18,
      },
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  // Calculations
  let calculatedSubtotal = 0;
  let calculatedItemsDiscount = 0;
  let calculatedItemsLabour = 0;
  let calculatedCost = 0;
  let calculatedGst = 0;
  let calculatedOtherCost = 0;

  const processedRows = items.map((it) => {
    const qty = Number(it.quantity) || 1;
    const rate = Number(it.sellingPrice) || 0;
    const cost = Number(it.purchasePrice) || 0;
    const labour = Number(it.labour) || 0;
    const disc = Number(it.discount) || 0;
    const othCost = Number(it.otherCost) || 0;
    const gstPct = Number(it.gstPercent) || 0;

    const baseSelling = qty * rate;
    const taxable = baseSelling + labour - disc;
    const gstAmt = taxable * (gstPct / 100);
    const lineTotal = taxable + gstAmt;
    const lineCost = qty * cost;
    const lineProfit = (baseSelling - lineCost) + labour - disc - othCost;

    calculatedSubtotal += baseSelling;
    calculatedItemsDiscount += disc;
    calculatedItemsLabour += labour;
    calculatedCost += lineCost;
    calculatedGst += gstAmt;
    calculatedOtherCost += othCost;

    return {
      ...it,
      lineTotal,
      lineProfit,
    };
  });

  const grandDiscount = calculatedItemsDiscount + Number(invoiceDiscount || 0);
  const grandLabour = calculatedItemsLabour + Number(invoiceLabour || 0);
  const grandTotal = calculatedSubtotal - grandDiscount + grandLabour + calculatedGst + Number(otherCharges || 0);
  const grossProfit = (calculatedSubtotal - calculatedCost) + grandLabour - grandDiscount - calculatedOtherCost;

  const remainingBalance = Math.max(0, grandTotal - Number(paidAmount || 0));

  const handleFullPayment = () => setPaidAmount(grandTotal);
  const handleCreditSale = () => setPaidAmount(0);

  const saveInvoice = async (printAfterSave = false) => {
    if (!selectedPartyId) {
      alert('Please select a customer or garage');
      return;
    }

    const validItems = items.filter((it) => it.product);
    if (validItems.length === 0) {
      alert('Please add at least one valid product');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        transactionDate,
        customerType,
        customerId: selectedPartyId,
        vehicleNumber,
        vehicleBrand,
        vehicleModel,
        items: validItems,
        discountTotal: Number(invoiceDiscount || 0),
        labourTotal: Number(invoiceLabour || 0),
        otherCharges: Number(otherCharges || 0),
        paidAmount: Number(paidAmount || 0),
        paymentMethod,
        referenceNumber,
        notes,
      };

      const res = await api.post('/sales', payload);
      if (res.success) {
        setCreatedSale(res.data);
        if (printAfterSave) {
          setPrintModalOpen(true);
        } else {
          navigate('/sales');
        }
      }
    } catch (err) {
      alert(err.message || 'Invoice generation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Title & Customer Type Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">New Invoice</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Create a point-of-sale invoice, update ledger, and compute instant gross profit.
          </p>
        </div>

        {/* Customer Type Toggle */}
        <div className="flex items-center bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setCustomerType('Customer');
              setSelectedPartyId('');
            }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              customerType === 'Customer'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Retail Customer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCustomerType('Garage');
              setSelectedPartyId('');
            }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              customerType === 'Garage'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Warehouse className="w-3.5 h-3.5" />
            <span>Garage Customer (Credit)</span>
          </button>
        </div>
      </div>

      {/* Customer Information Card */}
      <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Customer & Vehicle Information
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
              Select {customerType === 'Customer' ? 'Customer' : 'Garage'} *
            </label>
            <select
              required
              value={selectedPartyId}
              onChange={(e) => handlePartyChange(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">-- Choose {customerType} --</option>
              {customerType === 'Customer'
                ? customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))
                : garages.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.garageName} (Pending: {formatINR(g.totalPending)})
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Vehicle Number</label>
            <input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
              placeholder="e.g. GJ-05-CD-1234"
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 font-mono focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Vehicle Brand & Model</label>
            <input
              type="text"
              value={`${vehicleBrand} ${vehicleModel}`.trim()}
              onChange={(e) => setVehicleBrand(e.target.value)}
              placeholder="e.g. Hyundai Creta"
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Invoice Date *</label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Products & Labour</h2>
          <span className="text-xs text-gray-500">Live profit preview included</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="p-3 w-64">Product & SKU</th>
                <th className="p-3 text-center w-20">Qty</th>
                <th className="p-3 text-right w-24">Cost (₹)</th>
                <th className="p-3 text-right w-28">Rate (₹)</th>
                <th className="p-3 text-right w-24">Labour (₹)</th>
                <th className="p-3 text-right w-24">Disc (₹)</th>
                <th className="p-3 text-center w-20">GST %</th>
                <th className="p-3 text-right w-28">Line Total (₹)</th>
                <th className="p-3 text-right w-24">Est. Profit</th>
                <th className="p-3 text-center w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((row, idx) => {
                const proc = processedRows[idx];
                return (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-2.5">
                      <select
                        value={row.product}
                        onChange={(e) => handleProductSelect(idx, e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
                      >
                        <option value="">-- Choose Product --</option>
                        {products.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} [{p.sku}] (Stock: {p.currentStock})
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-2.5">
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-2 py-1.5 text-center text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                      />
                    </td>

                    <td className="p-2.5 text-right text-gray-500 font-mono">
                      {formatINR(row.purchasePrice)}
                    </td>

                    <td className="p-2.5">
                      <input
                        type="number"
                        min="0"
                        value={row.sellingPrice}
                        onChange={(e) => handleItemChange(idx, 'sellingPrice', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-2 py-1.5 text-right text-xs text-gray-900 font-semibold focus:outline-none focus:border-blue-600"
                      />
                    </td>

                    <td className="p-2.5">
                      <input
                        type="number"
                        min="0"
                        value={row.labour}
                        onChange={(e) => handleItemChange(idx, 'labour', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-2 py-1.5 text-right text-xs text-emerald-700 focus:outline-none focus:border-blue-600"
                      />
                    </td>

                    <td className="p-2.5">
                      <input
                        type="number"
                        min="0"
                        value={row.discount}
                        onChange={(e) => handleItemChange(idx, 'discount', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-2 py-1.5 text-right text-xs text-red-600 focus:outline-none focus:border-blue-600"
                      />
                    </td>

                    <td className="p-2.5">
                      <select
                        value={row.gstPercent}
                        onChange={(e) => handleItemChange(idx, 'gstPercent', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md px-1.5 py-1.5 text-xs text-center text-gray-700 focus:outline-none focus:border-blue-600"
                      >
                        <option value="0">0%</option>
                        <option value="5">5%</option>
                        <option value="12">12%</option>
                        <option value="18">18%</option>
                        <option value="28">28%</option>
                      </select>
                    </td>

                    <td className="p-2.5 text-right font-bold text-gray-900 text-sm font-mono">
                      {formatINR(proc.lineTotal)}
                    </td>

                    <td className="p-2.5 text-right font-semibold text-emerald-600 font-mono">
                      {formatINR(proc.lineProfit)}
                    </td>

                    <td className="p-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeItemRow(idx)}
                        disabled={items.length <= 1}
                        className="text-gray-400 hover:text-red-600 p-1 disabled:opacity-20 transition-colors"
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

        <div className="p-3 bg-gray-50 border-t border-gray-200">
          <button
            type="button"
            onClick={addItemRow}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Totals, Adjustments, Payment & Profit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Adjustments */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm space-y-3">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Invoice Adjustments
          </h2>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Invoice Extra Discount (₹)</label>
            <input
              type="number"
              min="0"
              value={invoiceDiscount}
              onChange={(e) => setInvoiceDiscount(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-red-600 font-semibold focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Extra Labour / Fitting (₹)</label>
            <input
              type="number"
              min="0"
              value={invoiceLabour}
              onChange={(e) => setInvoiceLabour(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-emerald-700 font-semibold focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Other Charges (₹)</label>
            <input
              type="number"
              min="0"
              value={otherCharges}
              onChange={(e) => setOtherCharges(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 font-semibold focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Notes / Instructions</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 1 Year warranty on wiring"
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Payment Collection */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Payment Collection
            </h2>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handleFullPayment}
                className="px-2 py-1 text-[10px] font-semibold rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                Full Paid
              </button>
              <button
                type="button"
                onClick={handleCreditSale}
                className="px-2 py-1 text-[10px] font-semibold rounded bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
              >
                Credit ₹0
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-600 mb-1">Amount Paid Now (₹)</label>
            <input
              type="number"
              min="0"
              max={grandTotal}
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-emerald-700 font-bold focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-600 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI / GPay / QR</option>
              <option value="CARD">Debit / Credit Card</option>
              <option value="BANK">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-600 mb-1">Reference / UTR #</label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Optional transaction reference"
              className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-2 border-t border-gray-100 flex justify-between items-center text-xs">
            <span className="text-gray-600">Balance Pending:</span>
            <span className={`font-bold text-sm ${remainingBalance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {formatINR(remainingBalance)}
            </span>
          </div>
        </div>

        {/* Invoice Summary & Actions Card */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div className="space-y-2 text-xs">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Invoice Summary
            </h2>
            <div className="flex justify-between text-gray-600">
              <span>Subtotal:</span>
              <span className="font-semibold text-gray-900">{formatINR(calculatedSubtotal)}</span>
            </div>
            <div className="flex justify-between text-red-600">
              <span>Discount:</span>
              <span>-{formatINR(grandDiscount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Labour:</span>
              <span>+{formatINR(grandLabour)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>GST:</span>
              <span>+{formatINR(calculatedGst)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Other Charges:</span>
              <span>+{formatINR(Number(otherCharges || 0))}</span>
            </div>

            <div className="border-t border-gray-200 pt-2 flex justify-between items-center text-base font-bold text-gray-900">
              <span>Grand Total:</span>
              <span className="text-xl text-blue-600">{formatINR(grandTotal)}</span>
            </div>

            <div className="flex justify-between text-xs text-gray-600 pt-1">
              <span>Paid:</span>
              <span className="font-semibold text-emerald-600">{formatINR(paidAmount)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>Pending:</span>
              <span className={`font-semibold ${remainingBalance > 0 ? 'text-amber-600' : 'text-gray-900'}`}>
                {formatINR(remainingBalance)}
              </span>
            </div>

            {/* Estimated Profit Box */}
            <div className="mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs">
              <div className="flex items-center justify-between font-semibold text-emerald-800">
                <span className="flex items-center">
                  <TrendingUp className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                  Gross Profit:
                </span>
                <span>{formatINR(grossProfit)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => saveInvoice(false)}
              className="flex-1 py-2.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium text-xs shadow-sm transition-colors flex items-center justify-center space-x-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Invoice</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => saveInvoice(true)}
              className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-sm transition-colors flex items-center justify-center space-x-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Save & Print</span>
            </button>
          </div>
        </div>
      </div>

      {/* Invoice Print Modal */}
      <InvoicePrintModal
        isOpen={printModalOpen}
        onClose={() => {
          setPrintModalOpen(false);
          navigate('/sales');
        }}
        sale={createdSale}
      />
    </div>
  );
}
