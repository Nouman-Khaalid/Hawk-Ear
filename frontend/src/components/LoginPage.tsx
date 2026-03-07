import { useState } from 'react';
import { Eye, EyeOff, Shield, Camera, Lock, ArrowRight, Wifi, Bell, Smartphone, Cloud, Zap, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../lib/apiService';
import VerificationScreen from './VerificationScreen';
import PasswordResetScreen from './PasswordResetScreen';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showVerification, setShowVerification] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);

  const { signIn } = useAuth();

  const handleGetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Send login verification code to email
      await authService.sendLoginVerification({ email, password });
      setShowVerification(true);
      console.log('✅ Verification code sent successfully');
    } catch (err: any) {
      console.error('❌ Send verification error:', err);
      setError(err.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (code: string) => {
    setError('');
    setLoading(true);

    try {
      const { error, success } = await signIn(email, password, code);
      if (!success && error) {
        setError(error.message);
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setShowVerification(false);
    setShowPasswordReset(false);
    setError('');
  };

  // Show password reset screen
  if (showPasswordReset) {
    return <PasswordResetScreen onBack={handleBack} />;
  }

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 perspective-1000 overflow-hidden">
      <div className="hidden lg:flex lg:w-3/5 bg-gradient-to-br from-slate-950 via-blue-950/30 to-slate-900 relative overflow-hidden">
        {/* Enhanced background effects */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(59,130,246,0.25),transparent_50%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_75%,rgba(14,165,233,0.2),transparent_60%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,rgba(6,182,212,0.15),transparent_70%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_40%,rgba(168,85,247,0.1),transparent_60%)]"></div>

        {/* Floating orbs with enhanced effects */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-cyan-500/15 rounded-full blur-3xl animate-float opacity-70"></div>
          <div className="absolute bottom-32 right-40 w-[28rem] h-[28rem] bg-gradient-to-tl from-cyan-500/20 to-purple-500/15 rounded-full blur-3xl animate-float-delayed opacity-80"></div>
          <div className="absolute top-1/3 left-1/2 w-80 h-80 bg-gradient-to-tr from-blue-400/12 to-cyan-400/8 rounded-full blur-3xl animate-float-slow opacity-60"></div>
          <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-gradient-to-bl from-purple-500/15 to-blue-500/10 rounded-full blur-3xl animate-float opacity-50"></div>
        </div>

        {/* Enhanced animated particles */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-10 left-16 w-2 h-2 bg-blue-400 rounded-full animate-ping opacity-40"></div>
          <div className="absolute top-1/4 right-1/4 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping opacity-50" style={{ animationDelay: '1s' }}></div>
          <div className="absolute bottom-1/3 left-1/5 w-2.5 h-2.5 bg-blue-300 rounded-full animate-ping opacity-45" style={{ animationDelay: '2s' }}></div>
          <div className="absolute top-2/3 right-1/3 w-1.5 h-1.5 bg-cyan-300 rounded-full animate-ping opacity-40" style={{ animationDelay: '3s' }}></div>
          <div className="absolute bottom-1/5 right-1/2 w-2 h-2 bg-purple-400 rounded-full animate-ping opacity-35" style={{ animationDelay: '4s' }}></div>
          <div className="absolute top-1/2 right-1/6 w-1 h-1 bg-cyan-500 rounded-full animate-ping opacity-45" style={{ animationDelay: '0.5s' }}></div>
          <div className="absolute bottom-1/2 left-1/6 w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping opacity-40" style={{ animationDelay: '2.5s' }}></div>
          <div className="absolute top-1/6 right-2/3 w-1 h-1 bg-purple-300 rounded-full animate-ping opacity-35" style={{ animationDelay: '1.8s' }}></div>
        </div>

        {/* Enhanced grid pattern */}
        <div className="absolute inset-0">
          <svg className="absolute inset-0 w-full h-full opacity-[0.08]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="enhanced-grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(59, 130, 246, 0.5)" strokeWidth="0.5"/>
                <circle cx="0" cy="0" r="1" fill="rgba(6, 182, 212, 0.3)"/>
                <circle cx="50" cy="50" r="1" fill="rgba(59, 130, 246, 0.3)"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#enhanced-grid)" />
          </svg>
        </div>

        {/* Enhanced floating lines */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-px h-32 bg-gradient-to-b from-transparent via-blue-400/40 to-transparent animate-float"></div>
          <div className="absolute top-1/3 right-1/3 w-px h-40 bg-gradient-to-b from-transparent via-cyan-400/40 to-transparent animate-float-delayed"></div>
          <div className="absolute bottom-1/4 left-1/3 w-px h-36 bg-gradient-to-b from-transparent via-purple-400/35 to-transparent animate-float-slow"></div>
          <div className="absolute top-1/2 right-1/5 w-px h-28 bg-gradient-to-b from-transparent via-blue-300/30 to-transparent animate-float"></div>
        </div>

        <div className="relative z-10 flex flex-col justify-between px-16 py-12 w-full">
          <div>
            {/* Enhanced logo section */}
            <div className="flex items-center gap-4 mb-16 animate-fade-in-up group cursor-pointer">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-cyan-500 to-purple-500 rounded-2xl blur-lg opacity-60 group-hover:opacity-85 transition-opacity duration-500"></div>
                <div className="relative w-16 h-16 bg-gradient-to-br from-blue-500 via-cyan-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/30 group-hover:scale-110 transition-all duration-500">
                  <Shield className="w-9 h-9 text-white drop-shadow-lg" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full flex items-center justify-center animate-pulse">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              </div>
              <div>
                <span className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent tracking-tight group-hover:from-cyan-200 group-hover:to-purple-200 transition-all duration-500">HAWK-EAR</span>
                <p className="text-xs text-slate-400 tracking-wider group-hover:text-slate-300 transition-colors font-medium">SECURITY INTELLIGENCE</p>
              </div>
            </div>

            {/* Enhanced hero section */}
            <h1 className="text-7xl font-bold text-white mb-8 leading-tight animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              Next-Generation<br />
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent animate-pulse">
                Security Intelligence
              </span>
            </h1>

            <p className="text-slate-300 text-xl mb-16 max-w-2xl leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              Enterprise-grade surveillance platform powered by advanced AI. Monitor, analyze, and respond to threats in real-time with unmatched precision and reliability.
            </p>

            <div className="space-y-4 mb-16">
              <div className="flex items-start gap-4 group animate-slide-in-right cursor-pointer p-4 rounded-xl hover:bg-slate-800/30 transition-all duration-300" style={{ animationDelay: '0.6s' }}>
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 bg-blue-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative w-12 h-12 rounded-lg bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center group-hover:bg-blue-500/20 group-hover:border-blue-500/50 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Camera className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-semibold mb-1 group-hover:text-blue-300 transition-colors">Intelligent Video Analytics</h3>
                  <p className="text-slate-400 text-sm leading-relaxed group-hover:text-slate-300 transition-colors">AI-powered object detection, facial recognition, and behavior analysis for comprehensive surveillance coverage.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 group animate-slide-in-right cursor-pointer p-4 rounded-xl hover:bg-slate-800/30 transition-all duration-300" style={{ animationDelay: '0.8s' }}>
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative w-12 h-12 rounded-lg bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center group-hover:bg-cyan-500/20 group-hover:border-cyan-500/50 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Bell className="w-6 h-6 text-cyan-400 group-hover:text-cyan-300 group-hover:animate-pulse transition-colors" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-semibold mb-1 group-hover:text-cyan-300 transition-colors">Real-Time Threat Alerts</h3>
                  <p className="text-slate-400 text-sm leading-relaxed group-hover:text-slate-300 transition-colors">Instant notifications for suspicious activities with smart filtering to reduce false positives.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 group animate-slide-in-right cursor-pointer p-4 rounded-xl hover:bg-slate-800/30 transition-all duration-300" style={{ animationDelay: '1s' }}>
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 bg-blue-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative w-12 h-12 rounded-lg bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center group-hover:bg-blue-500/20 group-hover:border-blue-500/50 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Cloud className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-semibold mb-1 group-hover:text-blue-300 transition-colors">Secure Cloud Storage</h3>
                  <p className="text-slate-400 text-sm leading-relaxed group-hover:text-slate-300 transition-colors">Military-grade encryption with unlimited scalable storage and instant accessibility from anywhere.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 group animate-slide-in-right cursor-pointer p-4 rounded-xl hover:bg-slate-800/30 transition-all duration-300" style={{ animationDelay: '1.2s' }}>
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-lg blur-lg opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <div className="relative w-12 h-12 rounded-lg bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center group-hover:bg-cyan-500/20 group-hover:border-cyan-500/50 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Smartphone className="w-6 h-6 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-semibold mb-1 group-hover:text-cyan-300 transition-colors">Multi-Platform Access</h3>
                  <p className="text-slate-400 text-sm leading-relaxed group-hover:text-slate-300 transition-colors">Monitor your security systems from desktop, mobile, or tablet with seamless synchronization.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-slate-800/50 animate-fade-in-up" style={{ animationDelay: '1.4s' }}>
              <div className="group cursor-pointer p-4 rounded-lg hover:bg-slate-800/30 transition-all duration-300">
                <div className="text-3xl font-bold text-white mb-1 group-hover:text-blue-400 group-hover:scale-110 transition-all">99.9%</div>
                <div className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">System Uptime</div>
              </div>
              <div className="group cursor-pointer p-4 rounded-lg hover:bg-slate-800/30 transition-all duration-300">
                <div className="text-3xl font-bold text-white mb-1 group-hover:text-cyan-400 group-hover:scale-110 transition-all">&lt;100ms</div>
                <div className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">Response Time</div>
              </div>
              <div className="group cursor-pointer p-4 rounded-lg hover:bg-slate-800/30 transition-all duration-300">
                <div className="text-3xl font-bold text-white mb-1 group-hover:text-blue-400 group-hover:scale-110 transition-all">24/7</div>
                <div className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">Live Support</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-8 text-xs text-slate-500 animate-fade-in-up" style={{ animationDelay: '1.6s' }}>
            <div className="flex items-center gap-2 group cursor-pointer transition-all duration-300 hover:text-slate-300">
              <Lock className="w-4 h-4 group-hover:scale-110 group-hover:text-blue-400 transition-all" />
              <span>ISO 27001 Certified</span>
            </div>
            <div className="flex items-center gap-2 group cursor-pointer transition-all duration-300 hover:text-slate-300">
              <Shield className="w-4 h-4 group-hover:scale-110 group-hover:text-cyan-400 transition-all" />
              <span>SOC 2 Type II Compliant</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 bg-slate-900 relative overflow-hidden lg:rounded-l-[3rem]">
        <div className="absolute inset-0 bg-gradient-to-tl from-slate-900 via-slate-900 to-slate-800 lg:rounded-l-[3rem]"></div>

        <div className="absolute inset-0">
          <div className="absolute top-10 right-20 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-20 left-20 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl animate-float-delayed"></div>
        </div>

        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 right-1/3 w-1 h-1 bg-blue-400 rounded-full animate-ping opacity-20"></div>
          <div className="absolute bottom-1/3 right-1/4 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping opacity-25" style={{ animationDelay: '1.5s' }}></div>
          <div className="absolute top-2/3 right-2/3 w-1 h-1 bg-blue-300 rounded-full animate-ping opacity-20" style={{ animationDelay: '3s' }}></div>
        </div>

        {showVerification ? (
          <VerificationScreen
            email={email}
            onBack={handleBack}
            onVerify={handleVerify}
            loading={loading}
            error={error}
          />
        ) : (
          <div className="w-full max-w-md relative z-10 transform-gpu transition-all duration-500 animate-scale-in">
            <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-700/50 p-8 lg:p-10 relative overflow-hidden"
                 style={{
                   boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05), inset 0 1px 0 0 rgba(255, 255, 255, 0.1)'
                 }}>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-cyan-500/5"></div>
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl"></div>

              <div className="relative z-10">
              <div className="lg:hidden mb-8 flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/30">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">HAWK-EAR</span>
              </div>

              <div className="mb-10 animate-fade-in-up">
                <div className="mb-4">
                  <h2 className="text-4xl font-bold text-white mb-2 bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                    Welcome Back
                  </h2>
                  <div className="h-1 w-20 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"></div>
                </div>
                <p className="text-slate-400 text-base">
                  Sign in to access your security command center
                </p>
              </div>

              <form onSubmit={handleGetCode} className="space-y-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                <div className="group">
                  <label htmlFor="email" className="block text-sm font-semibold text-slate-300 mb-3 group-hover:text-white transition-colors">
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-5 py-4 bg-slate-900/70 border-2 border-slate-700/50 text-white rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 focus:bg-slate-900 transition-all outline-none placeholder-slate-500 hover:border-slate-600 group-hover:shadow-lg group-hover:shadow-blue-500/5"
                      placeholder="your.email@company.com"
                      required
                    />
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-500/0 to-cyan-500/0 opacity-0 group-hover:opacity-5 transition-opacity pointer-events-none"></div>
                  </div>
                </div>

                <div className="group">
                  <label htmlFor="password" className="block text-sm font-semibold text-slate-300 mb-3 group-hover:text-white transition-colors">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-5 py-4 bg-slate-900/70 border-2 border-slate-700/50 text-white rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 focus:bg-slate-900 transition-all outline-none pr-12 placeholder-slate-500 hover:border-slate-600 group-hover:shadow-lg group-hover:shadow-cyan-500/5"
                      placeholder="Enter your password"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-all hover:scale-110"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/0 to-blue-500/0 opacity-0 group-hover:opacity-5 transition-opacity pointer-events-none"></div>
                  </div>
                </div>

                <div className="flex items-center justify-start pt-2">
                  <label className="flex items-center cursor-pointer group/check">
                    <div className="relative">
                      <input
                        type="checkbox"
                        className="peer w-5 h-5 text-blue-500 bg-slate-800 border-2 border-slate-600 rounded focus:ring-2 focus:ring-blue-500 focus:ring-offset-0 transition-all cursor-pointer"
                      />
                      <div className="absolute inset-0 rounded bg-gradient-to-br from-blue-500/20 to-cyan-500/20 opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none"></div>
                    </div>
                    <span className="ml-3 text-sm text-slate-300 group-hover/check:text-white transition-colors">Remember me</span>
                  </label>
                </div>

                {error && (
                  <div className="p-4 bg-red-500/10 border-2 border-red-500/30 rounded-xl backdrop-blur-sm animate-shake">
                    <p className="text-sm text-red-400 text-center font-medium">{error}</p>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative w-full bg-gradient-to-r from-blue-500 via-blue-600 to-cyan-500 hover:from-blue-600 hover:via-cyan-600 hover:to-cyan-600 text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/40 hover:shadow-cyan-500/50 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transform-gpu overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/0 via-white/20 to-cyan-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-cyan-400/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    {loading ? (
                      <div className="flex items-center gap-3 relative z-10">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span className="text-base">Sending Code...</span>
                      </div>
                    ) : (
                      <>
                        <span className="relative z-10 text-base">Get Verification Code</span>
                        <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="mt-8 pt-6 border-t border-slate-700/30 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
                  <div className="flex items-center gap-2 group/badge cursor-pointer">
                    <div className="w-6 h-6 rounded-full bg-slate-800/50 border border-slate-700/50 flex items-center justify-center group-hover/badge:border-blue-500/30 group-hover/badge:bg-blue-500/10 transition-all">
                      <Lock className="w-3 h-3 group-hover/badge:text-blue-400 transition-colors" />
                    </div>
                    <span className="group-hover/badge:text-slate-300 transition-colors">256-bit Encryption</span>
                  </div>
                  <div className="w-1 h-1 rounded-full bg-slate-700"></div>
                  <div className="flex items-center gap-2 group/badge cursor-pointer">
                    <div className="w-6 h-6 rounded-full bg-slate-800/50 border border-slate-700/50 flex items-center justify-center group-hover/badge:border-cyan-500/30 group-hover/badge:bg-cyan-500/10 transition-all">
                      <Shield className="w-3 h-3 group-hover/badge:text-cyan-400 transition-colors" />
                    </div>
                    <span className="group-hover/badge:text-slate-300 transition-colors">SOC 2 Compliant</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 text-center animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Forgot your password?{' '}
                    <button 
                      onClick={() => setShowPasswordReset(true)}
                      className="text-blue-400 hover:text-cyan-400 font-medium transition-colors relative group/reset inline-block"
                    >
                      <span className="relative z-10">Reset it here</span>
                      <div className="absolute bottom-0 left-0 w-0 h-px bg-gradient-to-r from-blue-400 to-cyan-400 group-hover/reset:w-full transition-all duration-300"></div>
                    </button>
                  </p>
                  <p className="text-xs text-slate-500">
                    Need access?{' '}
                    <button className="text-blue-400 hover:text-cyan-400 font-medium transition-colors relative group/contact inline-block">
                      <span className="relative z-10">Contact your system administrator</span>
                      <div className="absolute bottom-0 left-0 w-0 h-px bg-gradient-to-r from-blue-400 to-cyan-400 group-hover/contact:w-full transition-all duration-300"></div>
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
