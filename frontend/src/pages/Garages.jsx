import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Warehouse, Plus, Search, ChevronRight, Download, AlertTriangle, X } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';

export default function Garages() {
  const [garages, setGarages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [overLimit, setOverLimit] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Form
  const [formData, setFormData] = useState({
    garageName: '',
    ownerName: '',
    phone: '',
    whatsapp: '',
    address: '',
    gstin: '',
    creditLimit: 50000,
    paymentTerms: '15 Days Credit',
  });

  const fetchGarages = async () => {
    setLoading(true);
    try {
      let query = `?search=${encodeURIComponent(search)}`;
      if (overLimit) query += `&overLimit=true`;
      const res = await api.get(`/garages${query}`);
      if (res.success) setGarages(res.data);
    } catch (err) {
      console.error('Failed to load garages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGarages();
  }, [overLimit]);

  const handleCreateGarage = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/garages', formData);
      if (res.success) {
        setModalOpen(false);
        setFormData({
          garageName: '',
          ownerName: '',
          phone: '',
          whatsapp: '',
          address: '',
          gstin: '',
          creditLimit: 50000,
          paymentTerms: '15 Days Credit',
        });
        fetchGarages();
      }
    } catch (err) {
      alert(err.message || 'Failed to create garage');
    }
  };

  const handleExport = () => {
    const data = garages.map((g) => ({
      'Garage Name': g.garageName,
      'Owner Name': g.ownerName,
      Phone: g.phone,
      GSTIN: g.gstin || '-',
      'Credit Limit': g.creditLimit,
      'Payment Terms': g.paymentTerms,
      'Total Sales': g.totalSales,
      'Total Paid': g.totalPaid,
      'Pending Balance': g.totalPending,
    }));
    exportToExcel(data, 'Garage_Customer_Ledger_Master');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Garage Customers</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            B2B workshops, trade credit limits, and running outstanding accounts.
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
            onClick={() => setModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Garage</span>
          </button>
        </div>
      </div>

      {/* Filter and search */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchGarages()}
            placeholder="Search garage name, owner, or phone..."
            className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </div>

        <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={overLimit}
            onChange={(e) => setOverLimit(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Exceeding Credit Limit Only</span>
        </label>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Garage Business Name</th>
                <th className="p-3.5">Contact Person</th>
                <th className="p-3.5">Credit Terms</th>
                <th className="p-3.5 text-right">Credit Limit</th>
                <th className="p-3.5 text-right">Total Sales</th>
                <th className="p-3.5 text-right">Total Paid</th>
                <th className="p-3.5 text-right">Pending Balance</th>
                <th className="p-3.5 text-right">Statement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {garages.map((g) => {
                const isOver = g.totalPending > g.creditLimit;
                return (
                  <tr key={g._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <Link to={`/garages/${g._id}`} className="font-semibold text-gray-900 hover:text-blue-600">
                        {g.garageName}
                      </Link>
                      <span className="text-[11px] text-gray-500 block font-mono">
                        GSTIN: {g.gstin || 'Unregistered'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="text-gray-900 font-medium">{g.ownerName || '-'}</span>
                      <span className="text-[11px] text-gray-500 block">{g.phone}</span>
                    </td>
                    <td className="p-3.5 text-gray-600 font-medium">{g.paymentTerms}</td>
                    <td className="p-3.5 text-right font-medium text-gray-600">{formatINR(g.creditLimit)}</td>
                    <td className="p-3.5 text-right text-gray-700 font-medium">{formatINR(g.totalSales)}</td>
                    <td className="p-3.5 text-right text-emerald-600 font-medium">{formatINR(g.totalPaid)}</td>
                    <td className="p-3.5 text-right font-bold text-sm">
                      <span className={isOver ? 'text-red-600 flex items-center justify-end space-x-1' : 'text-amber-600'}>
                        {isOver && <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-600" />}
                        <span>{formatINR(g.totalPending)}</span>
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Link
                        to={`/garages/${g._id}`}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-white border border-gray-300 hover:bg-gray-50 text-blue-600 text-xs font-medium shadow-sm transition-colors"
                      >
                        <span>Ledger</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {garages.length === 0 && !loading && (
                <tr>
                  <td colSpan="8" className="p-12 text-center text-gray-400">
                    No garage customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Garage Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3">
              <h2 className="text-base font-bold text-gray-900">Add Garage Customer</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGarage} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Garage / Business Name *</label>
                <input
                  type="text"
                  required
                  value={formData.garageName}
                  onChange={(e) => setFormData({ ...formData, garageName: e.target.value })}
                  placeholder="Enter garage name"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Owner / Manager Name</label>
                  <input
                    type="text"
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    placeholder="Contact person"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="WhatsApp number"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    placeholder="Optional GSTIN"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">Workshop Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Near Katargam GIDC, Surat"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Credit Limit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.creditLimit}
                    onChange={(e) => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Payment Terms</label>
                  <input
                    type="text"
                    value={formData.paymentTerms}
                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                    placeholder="e.g. 15 Days Credit"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium shadow-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-sm transition-colors"
                >
                  Save Garage Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
