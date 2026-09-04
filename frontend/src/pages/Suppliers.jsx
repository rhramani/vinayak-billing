import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Plus, Search, ChevronRight, Download, X } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    supplierName: '',
    companyName: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    gstin: '',
  });

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/suppliers?search=${encodeURIComponent(search)}`);
      if (res.success) setSuppliers(res.data);
    } catch (err) {
      console.error('Failed to load suppliers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/suppliers', formData);
      if (res.success) {
        setModalOpen(false);
        setFormData({ supplierName: '', companyName: '', phone: '', whatsapp: '', email: '', address: '', gstin: '' });
        fetchSuppliers();
      }
    } catch (err) {
      alert(err.message || 'Failed to create supplier');
    }
  };

  const handleExport = () => {
    const data = suppliers.map((s) => ({
      'Company Name': s.companyName,
      'Contact Person': s.supplierName,
      Phone: s.phone,
      GSTIN: s.gstin || '-',
      'Total Purchases': s.totalPurchases,
      'Total Paid': s.totalPaid,
      'Current Payable': s.totalPending,
    }));
    exportToExcel(data, 'Suppliers_Master_Report');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Suppliers</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Distributors, wholesale suppliers, and trade payables ledger.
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
            <span>Add Supplier</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm flex items-center">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchSuppliers()}
            placeholder="Search company name, contact person, or phone..."
            className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Company / Supplier</th>
                <th className="p-3.5">Contact Details</th>
                <th className="p-3.5 text-right">Total Purchases</th>
                <th className="p-3.5 text-right">Total Paid</th>
                <th className="p-3.5 text-right">Payable Balance</th>
                <th className="p-3.5 text-right">Ledger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {suppliers.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <Link to={`/suppliers/${s._id}`} className="font-semibold text-gray-900 hover:text-blue-600">
                      {s.companyName}
                    </Link>
                    <span className="text-[11px] text-gray-500 block font-mono">
                      GSTIN: {s.gstin || 'Unregistered'}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className="text-gray-900 font-medium">{s.supplierName}</span>
                    <span className="text-[11px] text-gray-500 block">{s.phone}</span>
                  </td>
                  <td className="p-3.5 text-right text-gray-700 font-medium">{formatINR(s.totalPurchases)}</td>
                  <td className="p-3.5 text-right text-emerald-600 font-medium">{formatINR(s.totalPaid)}</td>
                  <td className="p-3.5 text-right font-bold text-sm">
                    <span className={s.totalPending > 0 ? 'text-amber-600' : 'text-gray-500'}>
                      {formatINR(s.totalPending)}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <Link
                      to={`/suppliers/${s._id}`}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-white border border-gray-300 hover:bg-gray-50 text-blue-600 text-xs font-medium shadow-sm transition-colors"
                    >
                      <span>Ledger</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {suppliers.length === 0 && !loading && (
                <tr>
                  <td colSpan="6" className="p-12 text-center text-gray-400">
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Supplier Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3">
              <h2 className="text-base font-bold text-gray-900">Add Wholesale Supplier</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Company / Firm Name *</label>
                <input
                  type="text"
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="e.g. Nippon Auto Accessories Ltd"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={formData.supplierName}
                    onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                    placeholder="Contact person"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Phone Number *</label>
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
                  <label className="block text-gray-700 font-medium mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                    placeholder="24AAAAA0000A1Z5"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 uppercase font-mono focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="supplier@domain.com"
                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">Warehouse Address / Hub</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Ring Road Spares Market, Surat"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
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
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
