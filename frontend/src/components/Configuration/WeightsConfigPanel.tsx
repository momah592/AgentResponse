import { useState, useEffect, useRef } from 'react';
import { Save, GripVertical, RotateCcw, Edit2, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';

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

const TIERS = ['None', 'Low', 'Medium', 'High', 'Very High'] as const;
type Tier = typeof TIERS[number];

const TIER_TO_WEIGHT: Record<Tier, number> = {
  'None':      0,
  'Low':       10,
  'Medium':    20,
  'High':      35,
  'Very High': 50,
};

// Updated Styles with Higher Contrast for better visibility
const TIER_STYLES: Record<Tier, { bg: string; text: string; border: string }> = {
  'None':      { 
    bg: 'bg-gray-200 dark:bg-gray-700', 
    text: 'text-gray-700 dark:text-gray-200', 
    border: 'border-gray-400 dark:border-gray-500' 
  },
  'Low':       { 
    bg: 'bg-green-200 dark:bg-green-900/50', 
    text: 'text-green-800 dark:text-green-300', 
    border: 'border-green-500 dark:border-green-700' 
  },
  'Medium':    { 
    bg: 'bg-amber-200 dark:bg-amber-900/50', 
    text: 'text-amber-800 dark:text-amber-300', 
    border: 'border-amber-500 dark:border-amber-700' 
  },
  'High':      { 
    bg: 'bg-orange-200 dark:bg-orange-900/50', 
    text: 'text-orange-800 dark:text-orange-300', 
    border: 'border-orange-500 dark:border-orange-700' 
  },
  'Very High': { 
    bg: 'bg-red-200 dark:bg-red-900/50', 
    text: 'text-red-800 dark:text-red-300', 
    border: 'border-red-500 dark:border-red-700' 
  },
};

const TIER_BADGE_CLASSES: Record<Tier, string> = {
  'None':      'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200',
  'Low':       'bg-green-200 text-green-800 dark:bg-green-900/60 dark:text-green-300',
  'Medium':    'bg-amber-200 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
  'High':      'bg-orange-200 text-orange-800 dark:bg-orange-900/60 dark:text-orange-300',
  'Very High': 'bg-red-200 text-red-800 dark:bg-red-900/60 dark:text-red-300',
};

const WEIGHT_TO_TIER = (w: number): Tier => {
  if (w === 0)  return 'None';
  if (w <= 10)  return 'Low';
  if (w <= 20)  return 'Medium';
  if (w <= 35)  return 'High';
  return 'Very High';
};

type Weights = Record<string, number>;

export default function WeightsConfigPanel() {
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [order, setOrder] = useState<string[]>(Object.keys(DEFAULT_WEIGHTS));
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [drawerTier, setDrawerTier] = useState<Tier>('Medium');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const draggingKey = useRef<string | null>(null);
  const dragOverKey = useRef<string | null>(null);

  useEffect(() => {
    api.get('/config/weights')
      .then((res) => {
        const raw: Weights = res.data.weights ?? res.data;
        const parsed = Object.fromEntries(
          Object.entries(raw).map(([k, v]) => [k, Math.round((v as number) * 100)])
        );
        const zeroed = Object.fromEntries(Object.keys(DEFAULT_WEIGHTS).map(k => [k, 0]));
        const merged = { ...zeroed, ...parsed };
        setWeights(merged);
        setOrder(Object.keys(merged));
      })
      .catch(() => {});
  }, []);

  const showToast = (text: string, ok: boolean) => {
    setMessage({ text, ok });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleDragStart = (key: string) => {
    draggingKey.current = key;
  };

  const handleDragOver = (e: React.DragEvent, key: string) => {
    e.preventDefault();
    dragOverKey.current = key;
  };

  const handleDrop = () => {
    const from = draggingKey.current;
    const to = dragOverKey.current;
    if (!from || !to || from === to) return;
    setOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(from);
      const toIdx = next.indexOf(to);
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, from);
      return next;
    });
    draggingKey.current = null;
    dragOverKey.current = null;
  };

  const openDrawer = (key: string) => {
    setEditingKey(key);
    setDrawerTier(WEIGHT_TO_TIER(weights[key]));
  };

  const closeDrawer = () => setEditingKey(null);

  const handleDrawerSave = () => {
    if (!editingKey) return;
    setWeights((prev) => ({ ...prev, [editingKey]: TIER_TO_WEIGHT[drawerTier] }));
    closeDrawer();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const tierLabels = Object.fromEntries(
        Object.entries(weights).map(([k, v]) => [k, WEIGHT_TO_TIER(v).toLowerCase().replace(' ', '_')])
      );
      await api.post('/config/weights', { weights: tierLabels });
      showToast('Changes saved successfully', true);
    } catch {
      showToast('Save failed. Please try again.', false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setWeights(DEFAULT_WEIGHTS);
    setOrder(Object.keys(DEFAULT_WEIGHTS));
    setMessage(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-brand-blue dark:text-blue-400">Guardrail Weights</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">Adjust evaluation weights and compliance thresholds</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-500 dark:text-gray-400 text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand-blue text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm font-medium"
          >
            <Save className="w-4 h-4" />
            Save Weights
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {order.map((key) => {
            const value = weights[key];
            const tier = WEIGHT_TO_TIER(value);
            return (
              <div
                key={key}
                draggable
                onDragStart={() => handleDragStart(key)}
                onDragOver={(e) => handleDragOver(e, key)}
                onDrop={handleDrop}
                className="flex items-center gap-4 px-6 py-5 hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors"
              >
                <span className="cursor-grab active:cursor-grabbing text-gray-300 dark:text-gray-600 hover:text-gray-400 flex-shrink-0">
                  <GripVertical className="w-5 h-5" />
                </span>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base text-brand-blue dark:text-blue-400 mb-1">
                    {GUARDRAIL_LABELS[key]}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{GUARDRAIL_DESCRIPTIONS[key]}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 dark:text-gray-500">Importance:</span>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${TIER_BADGE_CLASSES[tier]}`}>
                      {tier}
                    </span>
                  </div>
                </div>

                <button onClick={() => openDrawer(key)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors">
                  <Edit2 className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {editingKey && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl z-50 overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                    Edit — {GUARDRAIL_LABELS[editingKey]}
                  </h2>
                  <button onClick={closeDrawer} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors">
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{GUARDRAIL_DESCRIPTIONS[editingKey]}</p>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Importance level</label>
                  <div className="grid grid-cols-5 gap-2">
                    {TIERS.map((tier) => {
                      const isSelected = drawerTier === tier;
                      const ts = TIER_STYLES[tier];
                      return (
                        <button
                          key={tier}
                          onClick={() => setDrawerTier(tier)}
                          className={`py-2.5 px-2 text-xs font-semibold rounded-lg border-2 transition-all ${
                            isSelected
                              ? `${ts.bg} ${ts.text} ${ts.border}`
                              : 'bg-white dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-500'
                          }`}
                        >
                          {tier}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    This maps to a weight of <strong className="dark:text-gray-300">{TIER_TO_WEIGHT[drawerTier]}%</strong>
                  </p>
                </div>

                <div className="flex gap-3 mt-8">
                  <button
                    onClick={closeDrawer}
                    className="flex-1 px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-600 dark:text-gray-300 font-medium"
                  >
                    Cancel
                  </button>
                  <button onClick={handleDrawerSave} className="flex-1 px-4 py-2.5 bg-brand-blue text-white rounded-lg hover:opacity-90 transition-opacity font-medium">
                    Apply
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white"
            style={{ backgroundColor: message.ok ? '#16a34a' : '#DC2626' }}
          >
            {message.ok ? <Check className="w-4 h-4 flex-shrink-0" /> : <X className="w-4 h-4 flex-shrink-0" />}
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}