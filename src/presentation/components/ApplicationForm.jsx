// src/presentation/components/ApplicationForm.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function ApplicationForm() {
  const [formFields, setFormFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [applicationUuid, setApplicationUuid] = useState('');

  useEffect(() => {
    loadFormFields();
  }, []);

  const loadFormFields = async () => {
    try {
      const response = await axios.get('/api/get-form-fields');
      setFormFields(response.data.fields);
      
      // Initialize form data with default values
      const initialData = {};
      response.data.fields.forEach(field => {
        initialData[field.field_name] = field.field_type === 'checkbox' ? false : '';
      });
      setFormData(initialData);
      
      setLoading(false);
    } catch (err) {
      setError('Failed to load application form');
      setLoading(false);
    }
  };

  const handleChange = (fieldName, value) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const response = await axios.post('/api/submit-application', formData);
      setSuccess(true);
      setApplicationUuid(response.data.applicationUuid);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field) => {
    const commonClasses = "w-full bg-[#2b2d31] text-white rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#00D3EE] transition-all";
    
    switch (field.field_type) {
      case 'text':
      case 'email':
        return (
          <input
            type={field.field_type}
            id={field.field_name}
            value={formData[field.field_name] || ''}
            onChange={(e) => handleChange(field.field_name, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.is_required}
            className={commonClasses}
          />
        );

      case 'textarea':
        return (
          <textarea
            id={field.field_name}
            value={formData[field.field_name] || ''}
            onChange={(e) => handleChange(field.field_name, e.target.value)}
            placeholder={field.placeholder || ''}
            required={field.is_required}
            rows={6}
            className={`${commonClasses} resize-none`}
          />
        );

      case 'checkbox':
        return (
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              id={field.field_name}
              checked={formData[field.field_name] || false}
              onChange={(e) => handleChange(field.field_name, e.target.checked)}
              required={field.is_required}
              className="w-5 h-5 bg-[#2b2d31] border-2 border-gray-600 rounded checked:bg-[#00D3EE] checked:border-[#00D3EE] focus:ring-2 focus:ring-[#00D3EE] transition-all"
            />
            <span className="ml-3 text-gray-300">{field.field_label}</span>
          </label>
        );

      case 'select':
        const options = field.options ? JSON.parse(field.options) : [];
        return (
          <select
            id={field.field_name}
            value={formData[field.field_name] || ''}
            onChange={(e) => handleChange(field.field_name, e.target.value)}
            required={field.is_required}
            className={commonClasses}
          >
            <option value="">Select an option</option>
            {options.map((option, index) => (
              <option key={index} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#1e1f22] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#00D3EE] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading application form...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#1e1f22] flex items-center justify-center p-4">
        <div className="bg-[#2b2d31] rounded-xl p-8 max-w-2xl w-full shadow-2xl border border-[#00D3EE]/30">
          <div className="text-center">
            <div className="w-20 h-20 bg-[#00D3EE]/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-[#00D3EE]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">Application Submitted!</h2>
            <p className="text-gray-300 mb-6">
              Your application has been successfully submitted and our staff team will review it shortly.
              You will be notified through Discord when a decision has been made.
            </p>
            <div className="bg-[#1e1f22] rounded-lg p-4 mb-6">
              <p className="text-gray-400 text-sm mb-2">Application ID:</p>
              <p className="text-[#00D3EE] font-mono font-semibold break-all">{applicationUuid}</p>
            </div>
            <a
              href={`/status/${applicationUuid}`}
              className="inline-block bg-[#00D3EE] text-white font-semibold px-8 py-3 rounded-lg hover:bg-[#00B8D4] transition-all shadow-lg hover:shadow-xl"
            >
              Track Application Status
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1e1f22] py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-[#2b2d31] rounded-xl shadow-2xl overflow-hidden border border-[#00D3EE]/20">
          <div className="bg-gradient-to-r from-[#00D3EE] to-[#00B8D4] p-8">
            <h1 className="text-4xl font-bold text-white mb-2">Staff Application</h1>
            <p className="text-white/90">Join our Minecraft server staff team</p>
          </div>

          <form onSubmit={handleSubmit} className="p-8">
            {error && (
              <div className="mb-6 bg-red-500/10 border border-red-500 rounded-lg p-4">
                <p className="text-red-400 flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  {error}
                </p>
              </div>
            )}

            <div className="space-y-6">
              {formFields.map((field) => (
                <div key={field.id}>
                  {field.field_type !== 'checkbox' && (
                    <label htmlFor={field.field_name} className="block text-white font-semibold mb-2">
                      {field.field_label}
                      {field.is_required && <span className="text-[#00D3EE] ml-1">*</span>}
                    </label>
                  )}
                  {renderField(field)}
                  {field.validation_rules && (
                    <p className="text-gray-400 text-sm mt-1">
                      {JSON.parse(field.validation_rules).minLength && 
                        `Minimum ${JSON.parse(field.validation_rules).minLength} characters`}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <p className="text-gray-400 text-sm">
                <span className="text-[#00D3EE]">*</span> Required fields
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#00D3EE] text-white font-bold px-8 py-3 rounded-lg hover:bg-[#00B8D4] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl flex items-center"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Application
                    <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm">
            Already applied? <a href="/status" className="text-[#00D3EE] hover:underline">Check your application status</a>
          </p>
        </div>
      </div>
    </div>
  );
}