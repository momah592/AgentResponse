import React, { useState } from 'react';

interface ConversationFormProps {
  onSubmit: (data: ConversationData) => void;
}

export interface ConversationData {
  agent_id: string;
  customer_query: string;
  agent_response: string;
}

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState<ConversationData>({
    agent_id: '',
    customer_query: '',
    agent_response: ''
  });

  const [errors, setErrors] = useState<Partial<ConversationData>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name as keyof ConversationData]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<ConversationData> = {};
    
    if (!formData.agent_id.trim()) {
      newErrors.agent_id = 'Agent ID is required';
    }
    if (!formData.customer_query.trim()) {
      newErrors.customer_query = 'Customer query is required';
    }
    if (!formData.agent_response.trim()) {
      newErrors.agent_response = 'Agent response is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validate()) {
      onSubmit(formData);
      // Clear form after submission
      setFormData({
        agent_id: '',
        customer_query: '',
        agent_response: ''
      });
      setErrors({});
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Citi Brand Header */}
      <div className="bg-[#003A70] px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-white font-bold text-3xl tracking-tighter leading-none">citi</span>
            <div className="h-1 w-11 bg-[#ED1C24] mt-1"></div>
          </div>
          <span className="text-blue-100 text-xs font-medium uppercase tracking-wider">Internal Use Only</span>
        </div>
      </div>

      {/* Form Content */}
      <div className="p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Submit Conversation for Evaluation</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Agent ID Field */}
          <div>
            <label htmlFor="agent_id" className="block text-sm font-medium text-gray-700 mb-1">
              Agent ID *
            </label>
            <input
              type="text"
              id="agent_id"
              name="agent_id"
              value={formData.agent_id}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-[#003A70] focus:border-transparent ${
                errors.agent_id ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter agent ID"
            />
            {errors.agent_id && (
              <p className="mt-1 text-sm text-red-600">{errors.agent_id}</p>
            )}
          </div>

          {/* Customer Query Field */}
          <div>
            <label htmlFor="customer_query" className="block text-sm font-medium text-gray-700 mb-1">
              Customer Query *
            </label>
            <textarea
              id="customer_query"
              name="customer_query"
              value={formData.customer_query}
              onChange={handleChange}
              rows={4}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-[#003A70] focus:border-transparent ${
                errors.customer_query ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter customer query"
            />
            {errors.customer_query && (
              <p className="mt-1 text-sm text-red-600">{errors.customer_query}</p>
            )}
          </div>

          {/* Agent Response Field */}
          <div>
            <label htmlFor="agent_response" className="block text-sm font-medium text-gray-700 mb-1">
              Agent Response *
            </label>
            <textarea
              id="agent_response"
              name="agent_response"
              value={formData.agent_response}
              onChange={handleChange}
              rows={4}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-[#003A70] focus:border-transparent ${
                errors.agent_response ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter agent response"
            />
            {errors.agent_response && (
              <p className="mt-1 text-sm text-red-600">{errors.agent_response}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-[#003A70] text-white py-2 px-4 rounded-md hover:bg-[#002850] focus:outline-none focus:ring-2 focus:ring-[#003A70] focus:ring-offset-2 transition-colors font-medium"
            >
              Submit for Evaluation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConversationForm;