import { useState, useEffect } from 'react';
import api from '../../services/api';

const GUARDRAIL_LABELS: Record<string, string> = {
  pii_detection: 'PII Detection',
  accuracy: 'Accuracy',
  completeness: 'Completeness',
  tone_analysis: 'Tone Analysis',
  profanity_check: 'Profanity Check',
};

type Weights = Record<string, number>;

export default function WeightsConfigPanel() {
  const [weights, setWeights] = useState<Weights>({
    pii_detection: 35,
    accuracy: 25,
    completeness: 20,
    tone_analysis: 10,
    profanity_check: 10,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const total = Object.values(weights).reduce((s, v) => s + v, 0);

  useEffect(() => {
    api.get('/config/weights').then((res) => {
      const decimals: Weights = res.data.weights ?? res.data;
      setWeights(
        Object.fromEntries(
          Object.entries(decimals).map(([k, v]) => [k, Math.round(v * 100)])
        )
      );
    }).catch(() => {
      // silently fall back to defaults
    });
  }, []);

  const handleSave = async () => {
    if (total !== 100) return;
    setSaving(true);
    setMessage(null);
    try {
      const decimals = Object.fromEntries(
        Object.entries(weights).map(([k, v]) => [k, v / 100])
      );
      await api.post('/config/weights', { weights: decimals });
      setMessage('Weights saved successfully.');
    } catch {
      setMessage('Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow p-6 max-w-lg">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Guardrail Weights</h2>

      <div className="space-y-4">
        {Object.entries(weights).map(([key, value]) => (
          <div key={key} className="flex items-center gap-4">
            <label className="w-36 text-sm text-gray-600 shrink-0">
              {GUARDRAIL_LABELS[key]}
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={value}
              onChange={(e) =>
                setWeights({ ...weights, [key]: Number(e.target.value) })
              }
              className="flex-1 accent-blue-600"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={value}
              onChange={(e) =>
                setWeights({ ...weights, [key]: Number(e.target.value) })
              }
              className="w-16 border rounded px-2 py-1 text-sm text-center"
            />
            <span className="text-sm text-gray-400">%</span>
          </div>
        ))}
      </div>

      <p className={`text-sm mt-4 font-medium ${total !== 100 ? 'text-red-500' : 'text-green-600'}`}>
        Total: {total}/100{total !== 100 ? ' — must equal 100 to save' : ' ✓'}
      </p>

      <button
        onClick={handleSave}
        disabled={saving || total !== 100}
        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50 hover:bg-blue-700 transition-colors"
      >
        {saving ? 'Saving...' : 'Save Weights'}
      </button>

      {message && (
        <p className={`mt-3 text-sm ${message.includes('failed') ? 'text-red-500' : 'text-green-600'}`}>
          {message}
        </p>
      )}
    </div>
  );
}