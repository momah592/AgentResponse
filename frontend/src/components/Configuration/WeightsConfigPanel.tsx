import { useState, useEffect } from 'react';
import { Save, GripVertical, RotateCcw, Edit2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

const BRAND = '#255BE3';
const BRAND_HOVER = '#1E4FCC';

const GUARDRAIL_LABELS: Record<string, string> = {
  pii_detection: 'PII Detection',
  accuracy: 'Accuracy',
  completeness: 'Completeness',
  tone_analysis: 'Tone Analysis',
  profanity_check: 'Profanity Check',
  brand_voice_check: 'Brand Voice',
};

const GUARDRAIL_DESCRIPTIONS: Record<string, string> = {
  pii_detection: 'Detects and flags personally identifiable information in conversations',
  accuracy: 'Evaluates factual correctness and reliability of agent responses',
  completeness: 'Measures whether all required information was addressed in the response',
  tone_analysis: 'Evaluates the emotional tone and professionalism of agent responses',
  profanity_check: 'Detects inappropriate language and content policy violations',
  brand_voice_check: 'Evaluates adherence to professional brand voice and company policy',
};

const DEFAULT_WEIGHTS: Record<string, number> = {
  pii_detection: 35,
  accuracy: 25,
  completeness: 10,
  tone_analysis: 10,
  profanity_check: 5,
  brand_voice_check: 15,
};

type Weights = Record<string, number>;

export default function WeightsConfigPanel() {
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [drawerValue, setDrawerValue] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const total = Object.values(weights).reduce((s, v) => s + v, 0);
  const isValid = total === 100;

  useEffect(() => {
    api.get('/config/weights')
      .then((res) => {
        const raw: Weights = res.data.weights ?? res.data;
        setWeights(
          Object.fromEntries(
            Object.entries(raw).map(([k, v]) => [k, Math.round(v * 100)])
          )
        );
      })
      .catch(() => {});
  }, []);

  const openDrawer = (key: string) => {
    setEditingKey(key);
    setDrawerValue(weights[key]);
  };

  const closeDrawer = () => setEditingKey(null);

  const handleDrawerSave = () => {
    if (!editingKey) return;
    setWeights((prev) => ({ ...prev, [editingKey]: drawerValue }));
    closeDrawer();
  };

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    setMessage(null);
    try {
      const decimals = Object.fromEntries(
        Object.entries(weights).map(([k, v]) => [k, v / 100])
      );
      await api.post('/config/weights', { weights: decimals });
      setMessage({ text: 'Weights saved successfully.', ok: true });
    } catch {
      setMessage({ text: 'Save failed. Please try again.', ok: false });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setWeights(DEFAULT_WEIGHTS);
    setMessage(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1
          className="text-3xl font-display font-bold"
          style={{ color: BRAND }}
        >
          Guardrail Weights
        </h1>
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-500 text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !isValid}
            className="flex items-center gap-2 px-5 py-2.5 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            style={{ backgroundColor: BRAND }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = BRAND_HOVER)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = BRAND)}
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Weights'}
          </button>
        </div>
      </div>

      {/* Total indicator */}
      <div
        className="flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium"
        style={
          isValid
            ? { backgroundColor: '#EEF3FD', borderColor: '#A8C0F5', color: BRAND }
            : { backgroundColor: '#FFF0F0', borderColor: '#FCA5A5', color: '#DC2626' }
        }
      >
        <div
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: isValid ? BRAND : '#DC2626' }}
        />
        <span className="font-display">Total: {total}/100</span>
        {!isValid && <span className="font-normal ml-1">— must equal 100 to save</span>}
      </div>

      {/* List card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-100">
          {Object.entries(weights).map(([key, value]) => (
            <div
              key={key}
              className="flex items-center gap-4 px-6 py-5 hover:bg-gray-50/60 transition-colors"
            >
              {/* Grip */}
              <button className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-400 flex-shrink-0">
                <GripVertical className="w-5 h-5" />
              </button>

              {/* Main content */}
              <div className="flex-1 min-w-0">
                <h3
                  className="font-semibold text-base mb-1"
                  style={{ color: BRAND }}
                >
                  {GUARDRAIL_LABELS[key]}
                </h3>
                <p className="text-sm text-gray-500 mb-3">
                  {GUARDRAIL_DESCRIPTIONS[key]}
                </p>
                {/* Threshold row  */}
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400">Weight:</span>
                  <div className="w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${value}%`, backgroundColor: BRAND }}
                    />
                  </div>
                  <span
                    className="text-sm font-semibold font-display"
                    style={{ color: BRAND }}
                  >
                    {value}%
                  </span>
                </div>
              </div>

              {/* Right actions */}
              <div className="flex items-center gap-3 flex-shrink-0">
              {/* Edit pencil */}
                <button
                  onClick={() => openDrawer(key)}
                  className="p-2 hover:bg-gray-100 rounded transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback */}
      {message && (
        <p
          className="text-sm font-medium"
          style={{ color: message.ok ? BRAND : '#DC2626' }}
        >
          {message.text}
        </p>
      )}

      {/* Drawer */}
      <AnimatePresence>
        {editingKey && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-black/40 z-40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-800">
                    Edit Weight — {GUARDRAIL_LABELS[editingKey]}
                  </h2>
                  <button
                    onClick={closeDrawer}
                    className="p-2 hover:bg-gray-100 rounded transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                <p className="text-sm text-gray-500 mb-6">
                  {GUARDRAIL_DESCRIPTIONS[editingKey]}
                </p>

                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-gray-700">Weight</label>
                      <span
                        className="font-display text-sm font-semibold"
                        style={{ color: BRAND }}
                      >
                        {drawerValue}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={drawerValue}
                      onChange={(e) => setDrawerValue(Number(e.target.value))}
                      className="w-full h-2 rounded-full appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${BRAND} ${drawerValue}%, #e5e7eb ${drawerValue}%)`,
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Exact Value
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={drawerValue}
                      onChange={(e) =>
                        setDrawerValue(Math.min(100, Math.max(0, Number(e.target.value))))
                      }
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-white text-gray-800 font-display outline-none transition-colors"
                      onFocus={(e) => (e.currentTarget.style.borderColor = BRAND)}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-8">
                  <button
                    onClick={closeDrawer}
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-gray-600 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDrawerSave}
                    className="flex-1 px-4 py-2.5 text-white rounded-lg transition-colors font-medium"
                    style={{ backgroundColor: BRAND }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = BRAND_HOVER)}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = BRAND)}
                  >
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}