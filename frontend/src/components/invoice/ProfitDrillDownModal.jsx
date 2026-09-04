import React, { useState, useEffect } from 'react';
import { X, TrendingUp, Receipt, Wallet, AlertCircle } from 'lucide-react';
import { formatINR, formatDate } from '../../utils/formatters';
import api from '../../api/client';

export default function ProfitDrillDownModal({ isOpen, onClose, preset = 'today', customRange = {} }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'invoices' | 'expenses'

  useEffect(() => {
    if (!isOpen) return;

    const fetchDrilldown = async () => {
      setLoading(true);
      try {
        let url = `/dashboard/profit-drilldown?preset=${preset}`;
        if (preset === 'custom' && customRange.start && customRange.end) {
          url += `&startDate=${customRange.start}&endDate=${customRange.end}`;
        }
        const res = await api.get(url);
        if (res.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load drilldown:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDrilldown();
  }, [isOpen, preset, customRange]);

  if (!isOpen) return null;

  const s = data?.summary || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white border border-gray-200 w-full max-w-4xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-white">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100 text-blue-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Profit & Loss Calculation Drill-Down</h2>
              <p className="text-xs text-gray-500">
                Transparent accounting breakdown for selected timeframe ({preset.toUpperCase()})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 px-5 bg-gray-50/70">
          <button
            onClick={() => setActiveTab('summary')}
            className={`py-3 px-4 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'summary'
                ? 'border-blue-600 text-blue-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Calculation Formula
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-3 px-4 text-xs font-medium border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'invoices'
                ? 'border-blue-600 text-blue-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Contributing Invoices ({data?.invoices?.length || 0})</span>
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`py-3 px-4 text-xs font-medium border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'expenses'
                ? 'border-blue-600 text-blue-600 font-semibold'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Business Expenses ({data?.expenses?.length || 0})</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto flex-1 bg-white">
          {loading ? (
            <div className="py-16 text-center text-gray-500 text-sm">Loading financial equation...</div>
          ) : activeTab === 'summary' ? (
            <div className="max-w-2xl mx-auto space-y-4">
              {/* Formula Ledger Box */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 font-mono text-sm space-y-3">
                <div className="flex justify-between items-center text-gray-700">
                  <span>Sales Revenue (Base Item Total)</span>
                  <span className="text-gray-900 font-bold">{formatINR(s.salesRevenue)}</span>
                </div>
                <div className="flex justify-between items-center text-red-600">
                  <span>- Total Product Cost (Snapshot)</span>
                  <span>-{formatINR(s.productCost)}</span>
                </div>
                <div className="flex justify-between items-center text-emerald-600">
                  <span>+ Labour / Service Charges</span>
                  <span>+{formatINR(s.labourIncome)}</span>
                </div>
                <div className="flex justify-between items-center text-red-600">
                  <span>- Discounts & Direct Costs</span>
                  <span>-{formatINR((s.discounts || 0) + (s.otherCharges || 0))}</span>
                </div>

                <div className="border-t border-dashed border-gray-300 pt-3 flex justify-between items-center text-gray-900 font-bold text-base">
                  <span>= GROSS PROFIT</span>
                  <span className="text-emerald-600">{formatINR(s.grossProfit)}</span>
                </div>

                <div className="flex justify-between items-center text-amber-600 pt-2">
                  <span>- Shop Operating Expenses</span>
                  <span>-{formatINR(s.totalExpenses)}</span>
                </div>

                <div
                  className={`border-t-2 border-gray-300 pt-3 flex justify-between items-center font-bold text-lg ${
                    s.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  <span>= NET {s.netProfit >= 0 ? 'PROFIT' : 'LOSS'}</span>
                  <span>{formatINR(s.netProfit)}</span>
                </div>
              </div>

              {/* Explanatory notes */}
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 text-xs text-gray-600 space-y-1">
                <div className="flex items-center text-blue-700 font-semibold mb-1">
                  <AlertCircle className="w-4 h-4 mr-1.5" />
                  <span>Guaranteed Historical Integrity</span>
                </div>
                <p>
                  Every product item in the contributing sales has its cost frozen at the time of invoice creation.
                  Future changes to Product Master pricing will never alter these historical profit calculations.
                </p>
              </div>
            </div>
          ) : activeTab === 'invoices' ? (
            <div className="space-y-2">
              <div className="overflow-x-auto border border-gray-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    <tr>
                      <th className="p-3 font-semibold">Invoice #</th>
                      <th className="p-3 font-semibold">Date</th>
                      <th className="p-3 font-semibold">Customer</th>
                      <th className="p-3 font-semibold text-right">Selling Total</th>
                      <th className="p-3 font-semibold text-right">Product Cost</th>
                      <th className="p-3 font-semibold text-right">Labour</th>
                      <th className="p-3 font-semibold text-right">Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data?.invoices?.map((inv) => (
                      <tr key={inv._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="p-3 font-semibold text-blue-600">{inv.invoiceNumber}</td>
                        <td className="p-3 text-gray-500">{formatDate(inv.transactionDate)}</td>
                        <td className="p-3 text-gray-900 font-medium">
                          {inv.customerName}
                          <span className="text-[11px] text-gray-500 block font-normal">({inv.customerType})</span>
                        </td>
                        <td className="p-3 text-right font-medium text-gray-900">{formatINR(inv.grandTotal)}</td>
                        <td className="p-3 text-right text-red-600">-{formatINR(inv.totalCost)}</td>
                        <td className="p-3 text-right text-emerald-600">+{formatINR(inv.labourTotal)}</td>
                        <td className="p-3 text-right font-bold text-emerald-600">{formatINR(inv.grossProfit)}</td>
                      </tr>
                    ))}
                    {(!data?.invoices || data.invoices.length === 0) && (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-gray-400">
                          No sales recorded in this period
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="overflow-x-auto border border-gray-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    <tr>
                      <th className="p-3 font-semibold">Expense #</th>
                      <th className="p-3 font-semibold">Date</th>
                      <th className="p-3 font-semibold">Category</th>
                      <th className="p-3 font-semibold">Description</th>
                      <th className="p-3 font-semibold">Method</th>
                      <th className="p-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data?.expenses?.map((exp) => (
                      <tr key={exp._id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="p-3 font-semibold text-amber-600">{exp.expenseNumber}</td>
                        <td className="p-3 text-gray-500">{formatDate(exp.transactionDate)}</td>
                        <td className="p-3 text-gray-900 font-medium">{exp.categoryName}</td>
                        <td className="p-3 text-gray-500">{exp.description}</td>
                        <td className="p-3 text-gray-600">{exp.paymentMethod}</td>
                        <td className="p-3 text-right font-bold text-red-600">-{formatINR(exp.amount)}</td>
                      </tr>
                    ))}
                    {(!data?.expenses || data.expenses.length === 0) && (
                      <tr>
                        <td colSpan="6" className="p-8 text-center text-gray-400">
                          No business expenses recorded in this period
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          <span className="text-xs text-gray-500">
            Clicking on any KPI card opens this transparent audit drill-down.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
