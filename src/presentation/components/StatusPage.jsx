// src/presentation/components/StatusPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

export default function StatusPage() {
  const { uuid } = useParams();
  const [application, setApplication] = useState(null);
  const [voteStats, setVoteStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchUuid, setSearchUuid] = useState(uuid || '');

  useEffect(() => {
    if (uuid) {
      loadApplicationStatus(uuid);
    } else {
      setLoading(false);
    }
  }, [uuid]);

  const loadApplicationStatus = async (appUuid) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.get(`/api/get-application-status?uuid=${appUuid}`);
      setApplication(response.data.application);
      setVoteStats(response.data.voteStats);
    } catch (err) {
      setError(err.response?.data?.error || 'Application not found');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchUuid.trim()) {
      window.location.href = `/status/${searchUuid.trim()}`;
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-500',
      approved: 'bg-green-500',
      rejected: 'bg-red-500',
      under_review: 'bg-blue-500'
    };
    return colors[status] || 'bg-gray-500';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌',
      under_review: '🔍'
    };
    return icons[status] || '📋';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1e1f22] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#00D3EE] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading application status...</p>
        </div>
      </div>
    );
  }

  if (!uuid || error) {
    return (
      <div className="min-h-screen bg-[#1e1f22] py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-[#2b2d31] rounded-xl p-8 shadow-2xl border border-[#00D3EE]/20">
            <h1 className="text-3xl font-bold text-white mb-6 text-center">Track Application Status</h1>
            
            {error && (
              <div className="mb-6 bg-red-500/10 border border-red-500 rounded-lg p-4">
                <p className="text-red-400">{error}</p>
              </div>
            )}

            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <label htmlFor="uuid" className="block text-white font-semibold mb-2">
                  Enter your Application ID
                </label>
                <input
                  type="text"
                  id="uuid"
                  value={searchUuid}
                  onChange={(e) => setSearchUuid(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  className="w-full bg-[#1e1f22] text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#00D3EE] font-mono"
                  required
                />
              </div>
              
              <button
                type="submit"
                className="w-full bg-[#00D3EE] text-white font-bold py-3 rounded-lg hover:bg-[#00B8D4] transition-all shadow-lg"
              >
                Check Status
              </button>
            </form>

            <div className="mt-8 text-center">
              <a href="/" className="text-[#00D3EE] hover:underline">← Back to application form</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const approvalPercentage = application.total_votes > 0 
    ? Math.round((application.approval_votes / application.total_votes) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#1e1f22] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-[#2b2d31] rounded-xl shadow-2xl overflow-hidden border border-[#00D3EE]/20">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#00D3EE] to-[#00B8D4] p-8">
            <h1 className="text-4xl font-bold text-white mb-2">Application Status</h1>
            <p className="text-white/90 font-mono text-sm">{application.uuid}</p>
          </div>

          {/* Status Badge */}
          <div className="p-8">
            <div className="flex items-center justify-center mb-8">
              <div className={`${getStatusColor(application.status)} text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg flex items-center`}>
                <span className="text-2xl mr-2">{getStatusIcon(application.status)}</span>
                {application.status.replace('_', ' ').toUpperCase()}
              </div>
            </div>

            {/* Vote Summary */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="bg-[#1e1f22] rounded-lg p-6 text-center border border-gray-700">
                <p className="text-gray-400 text-sm mb-2">Total Votes</p>
                <p className="text-4xl font-bold text-white">{application.total_votes}</p>
              </div>
              
              <div className="bg-[#1e1f22] rounded-lg p-6 text-center border border-green-500/30">
                <p className="text-gray-400 text-sm mb-2">Approvals</p>
                <p className="text-4xl font-bold text-green-400">
                  {application.approval_votes}
                  <span className="text-xl ml-2">✅</span>
                </p>
              </div>
              
              <div className="bg-[#1e1f22] rounded-lg p-6 text-center border border-red-500/30">
                <p className="text-gray-400 text-sm mb-2">Rejections</p>
                <p className="text-4xl font-bold text-red-400">
                  {application.rejection_votes}
                  <span className="text-xl ml-2">❌</span>
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            {application.total_votes > 0 && (
              <div className="mb-8">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-400 text-sm">Approval Rate</span>
                  <span className="text-white font-bold">{approvalPercentage}%</span>
                </div>
                <div className="w-full h-4 bg-[#1e1f22] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-[#00D3EE] transition-all duration-500"
                    style={{ width: `${approvalPercentage}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Vote Breakdown by Role */}
            {voteStats.length > 0 && (
              <div className="bg-[#1e1f22] rounded-lg p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                  <span className="text-2xl mr-2">👥</span>
                  Votes by Staff Role
                </h2>
                <div className="space-y-4">
                  {voteStats.map((stat, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-white font-semibold mb-1">{stat.group_name}</p>
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-green-400">✅ {stat.approval_count}</span>
                          <span className="text-red-400">❌ {stat.rejection_count}</span>
                          <span className="text-gray-400">Total: {stat.total_count}</span>
                        </div>
                      </div>
                      <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{
                            width: `${stat.total_count > 0 ? (stat.approval_count / stat.total_count) * 100 : 0}%`
                          }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Info Message */}
            <div className="mt-8 bg-[#00D3EE]/10 border border-[#00D3EE]/30 rounded-lg p-4">
              <p className="text-gray-300 text-sm text-center">
                📬 You will be notified via Discord when your application status changes.
                Keep this page bookmarked to check for updates!
              </p>
            </div>

            {/* Submission Date */}
            <div className="mt-6 text-center">
              <p className="text-gray-400 text-sm">
                Submitted on {new Date(application.submitted_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <a href="/" className="text-[#00D3EE] hover:underline">← Submit a new application</a>
        </div>
      </div>
    </div>
  );
}