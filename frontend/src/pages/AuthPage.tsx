import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Activity, ShieldCheck, ArrowRight, Lock, Mail, User as UserIcon, Sparkles } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const { login, register, demoLogin, isLoading } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('demo@nexusflow.io');
  const [password, setPassword] = useState('Demo@12345');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('operator');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (isRegistering) {
        if (!fullName.trim()) {
          setError('Full name is required.');
          return;
        }
        await register(fullName, email, password, role);
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleDemoClick = async () => {
    setError(null);
    try {
      await demoLogin();
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    }
  };

  return (
    <div className="min-h-screen bg-nexus-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-md w-full relative z-10">
        {/* Brand Banner */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 shadow-xl glow-cyan mb-3">
            <Activity className="w-8 h-8 text-white animate-pulse" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Nexus<span className="text-cyan-400">Flow</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1 font-medium">
            Visual IoT Telemetry Monitoring & Automated Rule Engine
          </p>
        </div>

        {/* Demo Account Callout */}
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-blue-950/40 to-slate-900 border border-cyan-500/30 backdrop-blur-md shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Internship Evaluation Demo</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Ready to Test
            </span>
          </div>

          <div className="text-xs text-slate-300 font-mono space-y-0.5 bg-black/40 p-2.5 rounded-xl border border-slate-800">
            <div><span className="text-slate-500">Email:</span> demo@nexusflow.io</div>
            <div><span className="text-slate-500">Password:</span> Demo@12345</div>
            <div><span className="text-slate-500">Role:</span> Lead IoT Engineer (Admin)</div>
          </div>

          <button
            type="button"
            onClick={handleDemoClick}
            disabled={isLoading}
            className="mt-3 w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 flex items-center justify-center gap-2 shadow-md transition-all glow-cyan"
          >
            <span>⚡ 1-Click Instant Demo Login</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Box */}
        <div className="bg-nexus-card/90 border border-nexus-border rounded-2xl p-6 shadow-2xl backdrop-blur-xl">
          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-nexus-secondary p-1 mb-6 border border-nexus-border">
            <button
              type="button"
              onClick={() => { setIsRegistering(false); setError(null); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                !isRegistering ? 'bg-nexus-card text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsRegistering(true); setError(null); }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                isRegistering ? 'bg-nexus-card text-cyan-400 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Register Operator
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    required={isRegistering}
                    className="w-full pl-9 pr-3 py-2.5 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
            </div>

            {isRegistering && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Assigned Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2.5 bg-nexus-secondary border border-nexus-border rounded-xl text-sm text-slate-100 focus:outline-none focus:border-cyan-500 transition-colors"
                >
                  <option value="operator">Operator (Monitoring & Rule Triggering)</option>
                  <option value="admin">Administrator (Full Control)</option>
                  <option value="viewer">Viewer (Read-only)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isRegistering ? (
                'Create Account & Launch'
              ) : (
                'Sign In to Dashboard'
              )}
            </button>
          </form>
        </div>

        {/* Footer credentials reminder */}
        <div className="text-center text-xs text-slate-400 mt-6 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          <span>Infotact Solutions IoT Internship Project &bull; Dec 2026</span>
        </div>
      </div>
    </div>
  );
};
