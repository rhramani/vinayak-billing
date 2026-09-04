import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Lock, User, AlertCircle, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (u, p) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        {/* Logo and Header */}
        <div className="text-center mb-6">
          <div className="inline-flex w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 items-center justify-center text-blue-600 mb-3">
            <Car className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900">
            New Siddhi Vinayak
          </h1>
          <p className="text-xs font-semibold text-blue-600 mt-0.5">Car Accessories & Electricals</p>
          <p className="text-xs text-gray-500 mt-1">Billing, Accounting & Ledgers Suite</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-gray-700 font-medium mb-1.5">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm shadow-sm transition-colors disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Fill Credentials Helper */}
        <div className="mt-6 pt-5 border-t border-gray-200 text-xs">
          <div className="flex items-center space-x-1 font-medium text-gray-700 mb-2">
            <KeyRound className="w-3.5 h-3.5 text-blue-600" />
            <span>Master Access Credentials:</span>
          </div>

          <button
            type="button"
            onClick={() => handleQuickFill('admin', 'admin123')}
            className="w-full p-2.5 rounded-lg bg-gray-50 border border-gray-200 hover:border-blue-300 hover:bg-blue-50/50 flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="font-semibold text-gray-900 block text-xs">Admin / Owner</span>
              <span className="text-[11px] text-gray-500">Full System Access</span>
            </div>
            <span className="text-[11px] font-mono bg-white px-2 py-1 rounded border border-gray-200 text-gray-600">
              admin / admin123
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
