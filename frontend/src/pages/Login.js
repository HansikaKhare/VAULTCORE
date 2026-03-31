import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      const detail = err.response?.data?.message || err.response?.data?.error || 'Invalid credentials';
      setError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative"
        style={{
          backgroundImage: 'url(https://static.prod-images.emergentagent.com/jobs/842dcd6d-afba-4773-ab91-c4748d0fb959/images/4d2d80c6ee1482e93e0f2cffd2c02bd0b243fafd4afb81820c18d0a16448000d.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-[#1A362D]/70 flex flex-col justify-center items-center text-white p-12">
          <h1 className="font-serif text-5xl mb-4 tracking-tight">VaultCore</h1>
          <p className="text-xl text-white/80 font-sans">Secure Digital Banking</p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#F8F9F5]">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h2 className="font-serif text-3xl text-[#163329] mb-2">Welcome Back</h2>
            <p className="text-[#5C6A63]">Sign in to your account</p>
          </div>

          {error && (
            <div 
              data-testid="login-error-message"
              className="mb-6 p-4 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 rounded-lg text-[#9E2A2B] text-sm"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#163329] mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8A9A92]" />
                <input
                  data-testid="login-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D] transition-all"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#163329] mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8A9A92]" />
                <input
                  data-testid="login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 border border-[#E4E6E1] rounded-md bg-white text-[#163329] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/20 focus:border-[#1A362D] transition-all"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9A92] hover:text-[#163329]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              data-testid="login-submit-button"
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#1A362D] text-white font-medium rounded-md hover:bg-[#254D40] focus:outline-none focus:ring-2 focus:ring-[#1A362D]/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-[#5C6A63]">
            Don't have an account?{' '}
            <Link 
              to="/register" 
              data-testid="register-link"
              className="text-[#C46B5A] hover:text-[#A85848] font-medium"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
