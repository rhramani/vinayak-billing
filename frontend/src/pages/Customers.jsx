import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, Search, ChevronRight, Download, X } from 'lucide-react';
import api from '../api/client';
import { formatINR } from '../utils/formatters';
import { exportToExcel } from '../utils/exportUtils';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [hasPending, setHasPending] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // New Customer Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    whatsapp: '',
    address: '',
    vehicleNumber: '',
    brand: '',
    model: '',
  });

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      let query = `?search=${encodeURIComponent(search)}`;
      if (hasPending) query += `&hasPending=true`;
      const res = await api.get(`/customers${query}`);
      if (res.success) setCustomers(res.data);
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [hasPending]);

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        whatsapp: formData.whatsapp || formData.phone,
        address: formData.address,
        vehicles: formData.vehicleNumber
          ? [
              {
                vehicleNumber: formData.vehicleNumber.toUpperCase(),
                brand: formData.brand,
                model: formData.model,
              },
            ]
          : [],
      };

      const res = await api.post('/customers', payload);
      if (res.success) {
        setModalOpen(false);
        setFormData({ name: '', phone: '', whatsapp: '', address: '', vehicleNumber: '', brand: '', model: '' });
        fetchCustomers();
      }
    } catch (err) {
      alert(err.message || 'Failed to create customer');
    }
  };

  const handleExport = () => {
    const data = customers.map((c) => ({
      Name: c.name,
      Phone: c.phone,
      WhatsApp: c.whatsapp,
      Address: c.address,
      'Total Sales': c.totalSales,
      'Total Paid': c.totalPaid,
      'Pending Balance': c.totalPending,
    }));
    exportToExcel(data, 'Customer_Master_Report');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">Customers</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Customer directories, vehicle registrations, and ledger balance accounts.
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
            <span>Add Customer</span>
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
            onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
            placeholder="Search customer name, phone, or vehicle number..."
            className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-100"
          />
        </div>

        <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hasPending}
            onChange={(e) => setHasPending(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Show Pending Balances Only</span>
        </label>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-gray-600 font-semibold uppercase tracking-wide border-b border-gray-200">
              <tr>
                <th className="p-3.5">Customer Name</th>
                <th className="p-3.5">Phone & Contact</th>
                <th className="p-3.5">Registered Vehicles</th>
                <th className="p-3.5 text-right">Total Billed</th>
                <th className="p-3.5 text-right">Total Paid</th>
                <th className="p-3.5 text-right">Pending Balance</th>
                <th className="p-3.5 text-right">Ledger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3.5">
                    <Link to={`/customers/${c._id}`} className="font-semibold text-gray-900 hover:text-blue-600">
                      {c.name}
                    </Link>
                    <span className="text-[11px] text-gray-500 block">{c.address || 'Surat, Gujarat'}</span>
                  </td>
                  <td className="p-3.5">
                    <span className="text-gray-900 font-medium">{c.phone}</span>
                    {c.whatsapp && (
                      <span className="text-[11px] text-emerald-600 block">WA: {c.whatsapp}</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    {c.vehicles?.length > 0 ? (
                      <div>
                        <span className="font-mono text-gray-900 font-semibold">
                          {c.vehicles[0].vehicleNumber}
                        </span>
                        <span className="text-[11px] text-gray-500 block">
                          {c.vehicles[0].brand} {c.vehicles[0].model}
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right text-gray-700 font-medium">{formatINR(c.totalSales)}</td>
                  <td className="p-3.5 text-right text-emerald-600 font-medium">{formatINR(c.totalPaid)}</td>
                  <td className="p-3.5 text-right font-bold text-sm">
                    <span className={c.totalPending > 0 ? 'text-amber-600' : 'text-gray-500'}>
                      {formatINR(c.totalPending)}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <Link
                      to={`/customers/${c._id}`}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-white border border-gray-300 hover:bg-gray-50 text-blue-600 text-xs font-medium shadow-sm transition-colors"
                    >
                      <span>Ledger</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && !loading && (
                <tr>
                  <td colSpan="7" className="p-12 text-center text-gray-400">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3">
              <h2 className="text-base font-bold text-gray-900">Add New Customer</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">Address / Area</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Ring Road, Surat"
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 border-t border-gray-200">
                <span className="font-semibold text-gray-700 uppercase tracking-wide block mb-2">
                  Vehicle Details
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-gray-600 mb-1">Vehicle #</label>
                    <input
                      type="text"
                      value={formData.vehicleNumber}
                      onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                      placeholder="GJ-05-AB-1234"
                      className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-gray-900 uppercase font-mono text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1">Brand</label>
                    <input
                      type="text"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      placeholder="Hyundai"
                      className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-gray-900 text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1">Model</label>
                    <input
                      type="text"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      placeholder="Creta"
                      className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-gray-900 text-xs focus:outline-none focus:border-blue-600"
                    />
                  </div>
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
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
