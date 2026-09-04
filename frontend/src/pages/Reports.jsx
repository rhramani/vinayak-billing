import React, { useState, useEffect } from 'react';
import { FileBarChart2, Download, Calendar, Printer, Filter } from 'lucide-react';
import api from '../api/client';
import { formatINR, formatDate } from '../utils/formatters';
import { exportToExcel, exportToCSV } from '../utils/exportUtils';

export default function Reports() {
  const [reportType, setReportType] = useState('outstanding'); // 'outstanding' | 'sales' | 'purchases' | 'profit-loss'
  const [preset, setPreset] = useState('thisMonth');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      let endpoint = '';
      if (reportType === 'outstanding') endpoint = '/reports/outstanding';
      else if (reportType === 'sales') endpoint = `/reports/sales?preset=${preset}`;
      else if (reportType === 'purchases') endpoint = `/reports/purchases?preset=${preset}`;
      else if (reportType === 'profit-loss') endpoint = `/reports/profit-loss?preset=${preset}`;

      const res = await api.get(endpoint);
      if (res.success) setReportData(res.data);
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, preset]);

  const handleExportExcel = () => {
    if (!reportData) return;

    if (reportType === 'outstanding') {
      const rows = [
        ...(reportData.garages || []).map((g) => ({
          Category: 'Garage Customer',
          Name: g.garageName,
          Phone: g.phone,
          'Total Sales': g.totalSales,
          'Total Paid': g.totalPaid,
          'Outstanding Balance': g.totalPending,
        })),
        ...(reportData.customers || []).map((c) => ({
          Category: 'Retail Customer',
          Name: c.name,
          Phone: c.phone,
          'Total Sales': c.totalSales,
          'Total Paid': c.totalPaid,
          'Outstanding Balance': c.totalPending,
        })),
      ];
      exportToExcel(rows, 'Outstanding_Receivables_Report');
    } else if (reportType === 'sales') {
      const rows = (reportData.sales || []).map((s) => ({
        'Invoice #': s.invoiceNumber,
        Date: formatDate(s.transactionDate),
        Customer: s.customerName,
        Type: s.customerType,
        Vehicle: s.vehicleNumber || '-',
        'Grand Total': s.grandTotal,
        Paid: s.paidAmount,
        Balance: s.balanceAmount,
        Profit: s.grossProfit,
      }));
      exportToExcel(rows, 'Sales_Report');
    } else if (reportType === 'purchases') {
      const rows = (reportData.purchases || []).map((p) => ({
        'Purchase #': p.purchaseNumber,
        Date: formatDate(p.transactionDate),
        Supplier: p.supplierName,
        'Bill #': p.supplierBillNumber || '-',
        'Grand Total': p.grandTotal,
        Paid: p.paidAmount,
        Pending: p.pendingAmount,
      }));
      exportToExcel(rows, 'Purchases_Report');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Business Intelligence & Reports</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Audit-ready reporting for sales, purchases, customer receivables, supplier payables, and P&L
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold border border-gray-300 shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4 text-gray-500" />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Export to Excel</span>
          </button>
        </div>
      </div>

      {/* Report Switcher & Preset Filter */}
      <div className="bg-white border border-gray-200 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'outstanding', label: 'Outstanding Receivables & Payables' },
            { id: 'sales', label: 'Sales & Invoices' },
            { id: 'purchases', label: 'Purchases & Inventory Restock' },
            { id: 'profit-loss', label: 'Net Profit & Loss Statement' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setReportType(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                reportType === item.id
                  ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-xs'
                  : 'bg-white text-gray-600 hover:text-gray-900 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {reportType !== 'outstanding' && (
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            className="bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="thisWeek">This Week</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="all">All Historical Time</option>
          </select>
        )}
      </div>

      {/* Report View Area */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-gray-500 text-xs">Compiling financial data...</div>
        ) : reportType === 'outstanding' ? (
          <div className="space-y-6">
            {/* Top Summaries */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-gray-200">
                <span className="text-gray-500 text-xs block font-medium">Garage Customers Pending</span>
                <span className="text-xl font-bold text-amber-700 mt-1 block">
                  {formatINR(reportData?.totalGaragePending)}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-gray-200">
                <span className="text-gray-500 text-xs block font-medium">Retail Customers Pending</span>
                <span className="text-xl font-bold text-amber-700 mt-1 block">
                  {formatINR(reportData?.totalCustomerPending)}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-gray-200">
                <span className="text-gray-500 text-xs block font-medium">Total Wholesale Supplier Payables</span>
                <span className="text-xl font-bold text-red-600 mt-1 block">
                  {formatINR(reportData?.totalSupplierPayable)}
                </span>
              </div>
            </div>

            {/* Garages pending list */}
            <div>
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                Garage Accounts Pending ({reportData?.garages?.length || 0})
              </h3>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-gray-600 uppercase tracking-wider border-b border-gray-200 font-semibold">
                    <tr>
                      <th className="p-3">Garage Name</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3 text-right">Credit Limit</th>
                      <th className="p-3 text-right">Pending Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reportData?.garages?.map((g) => (
                      <tr key={g._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 font-semibold text-gray-900">{g.garageName}</td>
                        <td className="p-3 text-gray-600">
                          {g.ownerName} • {g.phone}
                        </td>
                        <td className="p-3 text-right text-gray-500">{formatINR(g.creditLimit)}</td>
                        <td className="p-3 text-right font-bold text-amber-700 text-sm">
                          {formatINR(g.totalPending)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Suppliers payables list */}
            <div>
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                Supplier Payables Outstanding ({reportData?.suppliers?.length || 0})
              </h3>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-gray-600 uppercase tracking-wider border-b border-gray-200 font-semibold">
                    <tr>
                      <th className="p-3">Supplier Name</th>
                      <th className="p-3">Contact</th>
                      <th className="p-3 text-right">Total Purchases</th>
                      <th className="p-3 text-right">Total Paid</th>
                      <th className="p-3 text-right">Amount We Owe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reportData?.suppliers?.map((s) => (
                      <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 font-semibold text-gray-900">{s.companyName}</td>
                        <td className="p-3 text-gray-600">
                          {s.supplierName} • {s.phone}
                        </td>
                        <td className="p-3 text-right text-gray-600">{formatINR(s.totalPurchases)}</td>
                        <td className="p-3 text-right text-emerald-700 font-semibold">{formatINR(s.totalPaid)}</td>
                        <td className="p-3 text-right font-bold text-red-600 text-sm">
                          {formatINR(s.totalPending)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : reportType === 'sales' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-gray-600 pb-3 border-b border-gray-200 font-medium">
              <span>Total Invoices: <strong className="text-gray-900">{reportData?.count || 0}</strong></span>
              <span>Total Billed: <strong className="text-gray-900">{formatINR(reportData?.totalSales)}</strong></span>
              <span>Total Gross Profit: <strong className="text-emerald-700">{formatINR(reportData?.totalProfit)}</strong></span>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 uppercase tracking-wider border-b border-gray-200 font-semibold">
                  <tr>
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Paid</th>
                    <th className="p-3 text-right">Due</th>
                    <th className="p-3 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reportData?.sales?.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-semibold text-blue-600 font-mono">{s.invoiceNumber}</td>
                      <td className="p-3 text-gray-600">{formatDate(s.transactionDate)}</td>
                      <td className="p-3 text-gray-900">
                        <span className="font-medium">{s.customerName}</span>
                        <span className="text-[10px] text-gray-500 block">({s.customerType})</span>
                      </td>
                      <td className="p-3 text-right font-bold text-gray-900">{formatINR(s.grandTotal)}</td>
                      <td className="p-3 text-right font-semibold text-emerald-700">{formatINR(s.paidAmount)}</td>
                      <td className="p-3 text-right font-semibold text-amber-700">{formatINR(s.balanceAmount)}</td>
                      <td className="p-3 text-right font-bold text-emerald-700">{formatINR(s.grossProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : reportType === 'purchases' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-gray-600 pb-3 border-b border-gray-200 font-medium">
              <span>Total Purchase Bills: <strong className="text-gray-900">{reportData?.count || 0}</strong></span>
              <span>Total Purchased: <strong className="text-gray-900">{formatINR(reportData?.totalPurchases)}</strong></span>
              <span>Total Paid: <strong className="text-emerald-700">{formatINR(reportData?.totalPaid)}</strong></span>
              <span>Total Pending: <strong className="text-red-600">{formatINR(reportData?.totalPending)}</strong></span>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-gray-600 uppercase tracking-wider border-b border-gray-200 font-semibold">
                  <tr>
                    <th className="p-3">Purchase #</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Bill #</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Paid</th>
                    <th className="p-3 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reportData?.purchases?.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-semibold text-blue-600 font-mono">{p.purchaseNumber}</td>
                      <td className="p-3 text-gray-600">{formatDate(p.transactionDate)}</td>
                      <td className="p-3 text-gray-900 font-semibold">{p.supplierName}</td>
                      <td className="p-3 text-gray-500 font-mono">{p.supplierBillNumber || '-'}</td>
                      <td className="p-3 text-right font-bold text-gray-900">{formatINR(p.grandTotal)}</td>
                      <td className="p-3 text-right font-semibold text-emerald-700">{formatINR(p.paidAmount)}</td>
                      <td className="p-3 text-right font-semibold text-red-600">{formatINR(p.pendingAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-w-xl mx-auto text-xs">
            <div className="flex justify-between items-center text-gray-800 p-3 rounded-xl bg-slate-50 border border-gray-200">
              <span className="font-medium">Sales Revenue</span>
              <span className="font-bold text-gray-900">{formatINR(reportData?.salesRevenue)}</span>
            </div>
            <div className="flex justify-between items-center text-red-700 p-3 rounded-xl bg-red-50/50 border border-red-100">
              <span className="font-medium">- Product Cost</span>
              <span className="font-bold">-{formatINR(reportData?.productCost)}</span>
            </div>
            <div className="flex justify-between items-center text-emerald-700 p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
              <span className="font-medium">+ Labour / Fitting</span>
              <span className="font-bold">+{formatINR(reportData?.labourIncome)}</span>
            </div>
            <div className="flex justify-between items-center text-amber-700 p-3 rounded-xl bg-amber-50/50 border border-amber-100">
              <span className="font-medium">- Discounts & Direct Costs</span>
              <span className="font-bold">-{formatINR((reportData?.discounts || 0) + (reportData?.otherCharges || 0))}</span>
            </div>
            <div className="flex justify-between items-center text-blue-900 p-3.5 rounded-xl bg-blue-50 border border-blue-200 font-bold text-sm">
              <span>= GROSS PROFIT</span>
              <span>{formatINR(reportData?.grossProfit)}</span>
            </div>
            <div className="flex justify-between items-center text-red-700 p-3 rounded-xl bg-red-50/50 border border-red-100">
              <span className="font-medium">- Business Operating Expenses</span>
              <span className="font-bold">-{formatINR(reportData?.totalExpenses)}</span>
            </div>
            <div className="flex justify-between items-center p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-base font-bold text-emerald-900">
              <span>= FINAL NET PROFIT</span>
              <span className="text-xl font-black text-emerald-700">{formatINR(reportData?.netProfit)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
