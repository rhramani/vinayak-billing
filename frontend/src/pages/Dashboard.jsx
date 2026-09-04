import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Receipt,
  Wallet,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Warehouse,
  Truck,
  CheckCircle2,
  PieChart as PieIcon,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import api from '../api/client';
import { formatINR } from '../utils/formatters';
import ProfitDrillDownModal from '../components/invoice/ProfitDrillDownModal';

const COLLECTION_COLORS = ['#2563eb', '#0d9488', '#0284c7', '#7c3aed', '#64748b'];

export default function Dashboard() {
  const [preset, setPreset] = useState('today');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [drilldownOpen, setDrilldownOpen] = useState(false);

  const fetchKPIs = async () => {
    setLoading(true);
    try {
      let url = `/dashboard/kpis?preset=${preset}`;
      if (preset === 'custom' && customStart && customEnd) {
        url += `&startDate=${customStart}&endDate=${customEnd}`;
      }
      const res = await api.get(url);
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKPIs();
  }, [preset, customStart, customEnd]);

  const s = data?.sales || {};
  const p = data?.profit || {};
  const r = data?.receivables || {};
  const pay = data?.payables || {};
  const pm = data?.payments || {};
  const trends = data?.trends || [];
  const alerts = data?.alerts || {};

  // Collections breakdown data for donut chart
  const collectionData = [
    { name: 'Cash', value: pm.cashReceived || 0 },
    { name: 'UPI', value: pm.upiReceived || 0 },
    { name: 'Card', value: pm.cardReceived || 0 },
    { name: 'Bank', value: pm.bankReceived || 0 },
    { name: 'Cheque', value: pm.chequeReceived || 0 },
  ].filter((item) => item.value > 0);

  return (
    <div className="space-y-6">
      {/* Top Header & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
          <p className="text-xs text-gray-500 mt-0.5">Good morning, Admin — Here is today's financial overview.</p>
        </div>

        {/* Date presets */}
        <div className="flex flex-wrap items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'thisWeek', label: 'This Week' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'lastMonth', label: 'Last Month' },
            { id: 'custom', label: 'Custom' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                preset === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Selector if selected */}
      {preset === 'custom' && (
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-gray-200 text-xs shadow-sm">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span className="text-gray-600 font-medium">From:</span>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="bg-white border border-gray-300 rounded-lg px-2.5 py-1 text-gray-900 text-xs focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
          <span className="text-gray-600 font-medium">To:</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="bg-white border border-gray-300 rounded-lg px-2.5 py-1 text-gray-900 text-xs focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </div>
      )}

      {/* 1. Primary Financial Cards (White, Subtle Gray Border, Clean Number Hierarchy) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales Card */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Sales</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-gray-900">{formatINR(s.totalSales)}</span>
            <div className="flex items-center justify-between text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              <span>{s.invoiceCount || 0} Invoices</span>
              <span className="text-emerald-600 font-medium">{formatINR(s.paidSales)} Paid</span>
              <span className="text-amber-600 font-medium">{formatINR(s.creditSales)} Credit</span>
            </div>
          </div>
        </div>

        {/* Gross Profit Card */}
        <div
          onClick={() => setDrilldownOpen(true)}
          className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm cursor-pointer hover:border-gray-300 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Gross Profit</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-gray-900">{formatINR(p.grossProfit)}</span>
            <div className="flex items-center justify-between text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              <span>Cost: {formatINR(p.productCost)}</span>
              <span className="text-blue-600 font-medium group-hover:underline flex items-center">
                Drill-down <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Expenses Card */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Expenses</span>
            <div className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-gray-900">{formatINR(p.totalExpenses)}</span>
            <div className="flex items-center justify-between text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              <span>Operating Costs</span>
              <span>Shop, Utilities, Misc</span>
            </div>
          </div>
        </div>

        {/* Net Profit / Loss Card - Strong Visual Focal Point */}
        <div
          onClick={() => setDrilldownOpen(true)}
          className={`bg-white border p-5 rounded-xl shadow-sm cursor-pointer transition-all hover:border-gray-300 ${
            p.netProfit >= 0 ? 'border-emerald-200 bg-emerald-50/10' : 'border-red-200 bg-red-50/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Net {p.netProfit >= 0 ? 'Profit' : 'Loss'}
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                p.netProfit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
              }`}
            >
              {p.netProfit >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
            </div>
          </div>
          <div className="mt-3">
            <span
              className={`text-2xl font-bold ${
                p.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {formatINR(p.netProfit)}
            </span>
            <div className="flex items-center justify-between text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
              <span>Gross - Expenses</span>
              <span className="text-blue-600 font-medium group-hover:underline flex items-center">
                Formula <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Financial Status Cards: Receivables, Payables, Collections */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Customer & Garage Receivables */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Customer Receivable</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
              Pending
            </span>
          </div>
          <span className="text-2xl font-bold text-gray-900">{formatINR(r.totalReceivable)}</span>
          <div className="mt-4 space-y-2 text-xs border-t border-gray-100 pt-3">
            <div className="flex justify-between items-center text-gray-600">
              <span className="flex items-center">
                <Warehouse className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                Garage Customers Pending:
              </span>
              <span className="font-semibold text-gray-900">{formatINR(r.garagePending)}</span>
            </div>
            <div className="flex justify-between items-center text-gray-600">
              <span className="flex items-center">
                <Users className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                Retail Customers Pending:
              </span>
              <span className="font-semibold text-gray-900">{formatINR(r.customerPending)}</span>
            </div>
          </div>
        </div>

        {/* Supplier Payables */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Supplier Payable</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
              Debt
            </span>
          </div>
          <span className="text-2xl font-bold text-gray-900">{formatINR(pay.totalPayable)}</span>
          <div className="mt-4 space-y-2 text-xs border-t border-gray-100 pt-3">
            <div className="flex justify-between items-center text-gray-600">
              <span className="flex items-center">
                <Truck className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                Wholesale Supplier Pending:
              </span>
              <span className="font-semibold text-gray-900">{formatINR(pay.supplierPending)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Status:</span>
              <span className="font-medium text-amber-600">Prompt payment eligible</span>
            </div>
          </div>
        </div>

        {/* Collections Breakdown */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Collected</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              All Modes
            </span>
          </div>
          <span className="text-2xl font-bold text-gray-900">{formatINR(pm.totalReceived)}</span>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs border-t border-gray-100 pt-3">
            <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span className="text-gray-500 block text-[11px]">Cash</span>
              <span className="font-semibold text-gray-900">{formatINR(pm.cashReceived)}</span>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span className="text-gray-500 block text-[11px]">UPI / QR</span>
              <span className="font-semibold text-gray-900">{formatINR(pm.upiReceived)}</span>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span className="text-gray-500 block text-[11px]">Card (POS)</span>
              <span className="font-semibold text-gray-900">{formatINR(pm.cardReceived)}</span>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span className="text-gray-500 block text-[11px]">Bank / Cheque</span>
              <span className="font-semibold text-gray-900">{formatINR((pm.bankReceived || 0) + (pm.chequeReceived || 0))}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Charts Section (White container, light gray grid, blue & green lines, clean tooltips) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales vs Profit Line Chart */}
        <div className="lg:col-span-2 bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900">Sales vs Profit (Last 7 Days)</h2>
              <p className="text-xs text-gray-500">Daily revenue and net profit performance</p>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="flex items-center text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 mr-1.5 inline-block"></span> Sales
              </span>
              <span className="flex items-center text-gray-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 mr-1.5 inline-block"></span> Net Profit
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '0.5rem',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                    color: '#0f172a',
                    fontSize: '12px',
                  }}
                  formatter={(val) => formatINR(val)}
                />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="netProfit" name="Net Profit" stroke="#16a34a" strokeWidth={2} fillOpacity={1} fill="url(#profitGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Collections Breakdown Donut Chart */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-0.5">Payment Collection Modes</h2>
            <p className="text-xs text-gray-500 mb-4">Breakdown for selected timeframe</p>
          </div>

          <div className="h-44 w-full">
            {collectionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={collectionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {collectionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLLECTION_COLORS[index % COLLECTION_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '0.5rem',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                      fontSize: '12px',
                    }}
                    formatter={(v) => formatINR(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                No collections recorded in this timeframe
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-gray-100">
            {collectionData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center text-gray-600">
                  <span
                    className="w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: COLLECTION_COLORS[idx % COLLECTION_COLORS.length] }}
                  ></span>
                  {item.name}:
                </span>
                <span className="font-semibold text-gray-900">{formatINR(item.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Outstanding Ledgers: Garages & Retail Customers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Highest Pending Garage Customers */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Warehouse className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-gray-900">Top Outstanding Garages</h2>
            </div>
            <span className="text-xs text-blue-600 font-medium">B2B Credit</span>
          </div>

          <div className="divide-y divide-gray-100">
            {alerts.highPendingGarages?.map((g) => (
              <div key={g._id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-gray-900">{g.garageName}</p>
                  <span className="text-[11px] text-gray-500">
                    {g.ownerName} • {g.phone}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-amber-600 block text-sm">{formatINR(g.totalPending)}</span>
                  <span className="text-[10px] text-gray-400">Limit: {formatINR(g.creditLimit)}</span>
                </div>
              </div>
            ))}
            {(!alerts.highPendingGarages || alerts.highPendingGarages.length === 0) && (
              <div className="py-6 text-center text-xs text-gray-400">No pending garage balances</div>
            )}
          </div>
        </div>

        {/* Highest Pending Retail Customers */}
        <div className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-gray-900">Top Outstanding Retail Customers</h2>
            </div>
            <span className="text-xs text-gray-500 font-medium">Receivables Follow-up</span>
          </div>

          <div className="divide-y divide-gray-100">
            {alerts.highPendingCustomers?.map((c) => (
              <div key={c._id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-gray-900">{c.name}</p>
                  <span className="text-[11px] text-gray-500">
                    {c.phone || 'No phone'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-600 block text-sm">{formatINR(c.totalPending)}</span>
                  <span className="text-[10px] text-gray-400">Total Sales: {formatINR(c.totalSales)}</span>
                </div>
              </div>
            ))}
            {(!alerts.highPendingCustomers || alerts.highPendingCustomers.length === 0) && (
              <div className="py-6 text-center text-xs text-emerald-600 flex items-center justify-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>All retail customer balances are clear!</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Profit Drill-Down Interactive Modal */}
      <ProfitDrillDownModal
        isOpen={drilldownOpen}
        onClose={() => setDrilldownOpen(false)}
        preset={preset}
        customRange={{ start: customStart, end: customEnd }}
      />
    </div>
  );
}
