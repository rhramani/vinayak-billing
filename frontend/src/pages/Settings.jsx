import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, ShieldCheck, Store, FileText, CreditCard } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, isAdmin } = useAuth();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/settings');
        if (res.success) setSettings(res.data);
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Only Admin users can modify business settings');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const res = await api.put('/settings', settings);
      if (res.success) {
        setSettings(res.data);
        setMessage('Settings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      alert(err.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-20 text-center text-gray-500 text-xs">Loading shop settings...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">System & Shop Settings</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure shop profile, GSTIN, invoice numbering prefixes, and bank settlement details
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        )}
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-semibold">
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Shop Profile */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
            <Store className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-bold text-gray-900">Business & Shop Information</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Business Name</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.shopName || ''}
                onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Tagline / Speciality</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.tagline || ''}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Phone Number</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.phone || ''}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">WhatsApp</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.whatsapp || ''}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">GSTIN</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.gstin || ''}
                onChange={(e) => setSettings({ ...settings, gstin: e.target.value.toUpperCase() })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono uppercase font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-gray-700 font-semibold mb-1.5">Full Physical Address</label>
            <input
              type="text"
              disabled={!isAdmin}
              value={settings?.address || ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
            />
          </div>
        </div>

        {/* Invoice Numbering Prefixes */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
            <FileText className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-bold text-gray-900">Document Numbering Prefixes</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Invoice Prefix</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.invoicePrefix || ''}
                onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-blue-600 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Purchase Prefix</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.purchasePrefix || ''}
                onChange={(e) => setSettings({ ...settings, purchasePrefix: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Payment Prefix</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.paymentPrefix || ''}
                onChange={(e) => setSettings({ ...settings, paymentPrefix: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Return Prefix</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.returnPrefix || ''}
                onChange={(e) => setSettings({ ...settings, returnPrefix: e.target.value })}
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>
        </div>

        {/* Bank & Settlement Details */}
        <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
            <CreditCard className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-bold text-gray-900">Bank Account & QR Details</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Account Holder Name</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.bankDetails?.accountName || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bankDetails: { ...settings.bankDetails, accountName: e.target.value },
                  })
                }
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Bank Name</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.bankDetails?.bankName || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bankDetails: { ...settings.bankDetails, bankName: e.target.value },
                  })
                }
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">Account Number</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.bankDetails?.accountNumber || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bankDetails: { ...settings.bankDetails, accountNumber: e.target.value },
                  })
                }
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">IFSC Code</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.bankDetails?.ifsc || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bankDetails: { ...settings.bankDetails, ifsc: e.target.value.toUpperCase() },
                  })
                }
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1.5">UPI ID</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings?.bankDetails?.upiId || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    bankDetails: { ...settings.bankDetails, upiId: e.target.value },
                  })
                }
                className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-gray-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
