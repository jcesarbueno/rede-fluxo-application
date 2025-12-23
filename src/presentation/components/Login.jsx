// src/presentation/components/Login.jsx
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email'); // 'email' or 'token'
  const [email, setEmail] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/auth-login', { email });
      
      // In production, token would be sent via email
      // For development, it's returned in the response
      if (response.data.accessToken) {
        alert(`Development Mode: Your access token is: ${response.data.accessToken}`);
      }

      setStep('token');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send access token');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyToken = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/auth-verify', { accessToken });
      
      // Store JWT and user info
      localStorage.setItem('jwt', response.data.jwt);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      // Redirect to admin dashboard
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired access token');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1e1f22] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-[#2b2d31] rounded-xl shadow-2xl overflow-hidden border border-[#00D3EE]/20">
          <div className="bg-gradient-to-r from-[#00D3EE] to-[#00B8D4] p-8 text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Staff Login</h1>
            <p className="text-white/90 text-sm">Access the admin dashboard</p>
          </div>

          <div className="p-8">
            {error && (
              <div className="mb-6 bg-red-500/10 border border-red-500 rounded-lg p-4">
                <p className="text-red-400 text-sm flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  {error}
                </p>
              </div>
            )}

            {step === 'email' ? (
              <form onSubmit={handleRequestToken} className="space-y-6">
                <div>
                  <label htmlFor="email" className="block text-white font-semibold mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@example.com"
                    required
                    className="w-full bg-[#1e1f22] text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#00D3EE]"
                  />
                  <p className="text-gray-400 text-xs mt-2">
                    Enter your registered staff email to receive an access token
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#00D3EE] text-white font-bold py-3 rounded-lg hover:bg-[#00B8D4] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Access Token
                      <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyToken} className="space-y-6">
                <div>
                  <label htmlFor="token" className="block text-white font-semibold mb-2">
                    Access Token
                  </label>
                  <input
                    type="text"
                    id="token"
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="Enter the token from your email"
                    required
                    className="w-full bg-[#1e1f22] text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#00D3EE] font-mono text-sm"
                  />
                  <p className="text-gray-400 text-xs mt-2">
                    Check your email for the access token
                  </p>
                </div>

                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setError('');
                      setAccessToken('');
                    }}
                    className="flex-1 bg-[#1e1f22] text-gray-400 font-semibold py-3 rounded-lg hover:bg-[#313338] transition-all"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-[#00D3EE] text-white font-bold py-3 rounded-lg hover:bg-[#00B8D4] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        Verifying...
                      </>
                    ) : (
                      <>
                        Login
                        <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-8 pt-6 border-t border-gray-700">
              <p className="text-gray-400 text-sm text-center">
                Not a staff member? <a href="/" className="text-[#00D3EE] hover:underline">Submit an application</a>
              </p>
            </div>

            <div className="mt-6 bg-[#00D3EE]/10 border border-[#00D3EE]/30 rounded-lg p-4">
              <p className="text-gray-300 text-xs">
                <strong>Security Note:</strong> Access tokens are single-use and expire after 24 hours. 
                Never share your access token with anyone.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-gray-500 text-xs">
            Protected by JWT authentication and rate limiting
          </p>
        </div>
      </div>
    </div>
  );
}