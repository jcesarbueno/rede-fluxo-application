// src/presentation/components/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [voteType, setVoteType] = useState('approve');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      loadApplications();
    }
  }, [user, statusFilter]);

  const checkAuth = () => {
    const jwt = localStorage.getItem('jwt');
    const userData = localStorage.getItem('user');

    if (!jwt || !userData) {
      navigate('/login');
      return;
    }

    setUser(JSON.parse(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${jwt}`;
  };

  const loadApplications = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/get-applications?status=${statusFilter}`);
      setApplications(response.data.applications);
    } catch (err) {
      setError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await axios.post('/api/vote-application', {
        applicationUuid: selectedApp.uuid,
        voteType,
        comment: comment.trim() || null
      });

      setSuccess(`Vote recorded successfully!`);
      setComment('');
      setSelectedApp(null);
      loadApplications();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record vote');
    }
  };

  const logout = () => {
    localStorage.removeItem('jwt');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-[#1e1f22] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#00D3EE] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1e1f22]">
      {/* Header */}
      <header className="bg-[#2b2d31] border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Staff Dashboard</h1>
            <p className="text-gray-400 text-sm">Welcome, {user?.username}</p>
          </div>
          <div className="flex items-center space-x-4">
            <span className="px-3 py-1 bg-[#00D3EE]/20 text-[#00D3EE] rounded-full text-sm font-semibold">
              {user?.role}
            </span>
            <button
              onClick={logout}
              className="text-gray-400 hover:text-white transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Status Filter */}
        <div className="mb-6 flex space-x-2">
          {['pending', 'under_review', 'approved', 'rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                statusFilter === status
                  ? 'bg-[#00D3EE] text-white'
                  : 'bg-[#2b2d31] text-gray-400 hover:bg-[#313338]'
              }`}
            >
              {status.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 bg-green-500/10 border border-green-500 rounded-lg p-4">
            <p className="text-green-400">{success}</p>
          </div>
        )}

        {/* Applications Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-[#00D3EE] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-400">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg">No {statusFilter} applications found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {applications.map((app) => (
              <div
                key={app.id}
                className="bg-[#2b2d31] rounded-xl p-6 border border-gray-700 hover:border-[#00D3EE]/50 transition-all cursor-pointer"
                onClick={() => setSelectedApp(app)}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-gray-400 font-mono">{app.uuid.slice(0, 8)}...</span>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    app.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                    app.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                    app.status === 'under_review' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {app.status.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  {Object.entries(app.fieldValues).slice(0, 3).map(([key, value]) => (
                    <div key={key}>
                      <p className="text-xs text-gray-400">{key}</p>
                      <p className="text-white text-sm truncate">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-3">
                    <span className="text-green-400">✅ {app.approval_votes}</span>
                    <span className="text-red-400">❌ {app.rejection_votes}</span>
                  </div>
                  <span className="text-gray-400 text-xs">
                    {new Date(app.submitted_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Vote Modal */}
      {selectedApp && user?.permissions?.canVote && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-[#2b2d31] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-[#00D3EE] to-[#00B8D4] p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white">Application Details</h2>
              <button
                onClick={() => setSelectedApp(null)}
                className="text-white hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <p className="text-xs text-gray-400 mb-1">Application ID</p>
                <p className="text-white font-mono text-sm">{selectedApp.uuid}</p>
              </div>

              <div className="space-y-4 mb-6">
                {Object.entries(selectedApp.fieldValues).map(([key, value]) => (
                  <div key={key}>
                    <p className="text-sm text-gray-400 mb-1">{key}</p>
                    <p className="text-white">{value}</p>
                  </div>
                ))}
              </div>

              <div className="bg-[#1e1f22] rounded-lg p-4 mb-6">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-white">{selectedApp.total_votes}</p>
                    <p className="text-xs text-gray-400">Total Votes</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-400">{selectedApp.approval_votes}</p>
                    <p className="text-xs text-gray-400">Approvals</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-red-400">{selectedApp.rejection_votes}</p>
                    <p className="text-xs text-gray-400">Rejections</p>
                  </div>
                </div>
              </div>

              {selectedApp.status !== 'approved' && selectedApp.status !== 'rejected' && (
                <form onSubmit={handleVote} className="space-y-4">
                  <div>
                    <label className="block text-white font-semibold mb-2">Your Vote</label>
                    <div className="flex space-x-4">
                      <button
                        type="button"
                        onClick={() => setVoteType('approve')}
                        className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                          voteType === 'approve'
                            ? 'bg-green-500 text-white'
                            : 'bg-[#1e1f22] text-gray-400 hover:bg-[#313338]'
                        }`}
                      >
                        ✅ Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoteType('reject')}
                        className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                          voteType === 'reject'
                            ? 'bg-red-500 text-white'
                            : 'bg-[#1e1f22] text-gray-400 hover:bg-[#313338]'
                        }`}
                      >
                        ❌ Reject
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-white font-semibold mb-2">
                      Comment (Optional)
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Add a comment about your decision..."
                      rows={3}
                      className="w-full bg-[#1e1f22] text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#00D3EE] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#00D3EE] text-white font-bold py-3 rounded-lg hover:bg-[#00B8D4] transition-all"
                  >
                    Submit Vote
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}