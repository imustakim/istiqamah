import React, { useId, useState } from 'react';
import { X, Check, Trash2, Archive } from 'lucide-react';
import { Habit, HabitCategory, HabitFrequency } from '../types';
import { IconRenderer } from './IconRenderer';
import { AVAILABLE_ICONS } from '../utils/icons';
import { Dialog } from './ui/Dialog';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface HabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveHabit: (habit: Habit) => void;
  onDeleteHabit?: (habitId: string) => void;
  onArchiveHabit?: (habitId: string, archived: boolean) => void;
  initialHabit?: Habit | null;
}

const CATEGORIES: HabitCategory[] = [
  'Spiritual',
  'Health',
  'Fitness',
  'Productivity',
  'Mindfulness',
  'Learning',
  'Personal'
];

const MINERAL_SWATCHES = [
  { label: 'Burnished Brass', hex: '#8A6427' },
  { label: 'Pine Slate', hex: '#2A6F6D' },
  { label: 'Harbor Slate', hex: '#3F6C7A' },
  { label: 'Steel Graphite', hex: '#5B6472' },
  { label: 'Sage Stone', hex: '#526B5D' },
  { label: 'Olive Ash', hex: '#6D6A5E' },
  { label: 'Umber Clay', hex: '#7C5D4F' },
  { label: 'Muted Terracotta', hex: '#8A5648' }
];

const PRESETS: Array<{
  name: string;
  category: HabitCategory;
  icon: string;
  color: string;
  desc: string;
}> = [
  {
    name: 'Quran Memorization / Hifz',
    category: 'Spiritual',
    icon: 'BookOpen',
    color: '#8A6427',
    desc: 'Review 1 page and memorize new verses'
  },
  {
    name: 'Morning Walk in Sunlight',
    category: 'Health',
    icon: 'Sun',
    color: '#6D6A5E',
    desc: '15–20 min walk after Fajr'
  },
  {
    name: '30 Min Strength & Mobility',
    category: 'Fitness',
    icon: 'Dumbbell',
    color: '#7C5D4F',
    desc: 'Focused physical movement'
  },
  {
    name: 'Hydrate 2.5 Liters',
    category: 'Health',
    icon: 'Droplets',
    color: '#3F6C7A',
    desc: 'Consistent hydration throughout the day'
  },
  {
    name: 'Deep Work (90 Mins)',
    category: 'Productivity',
    icon: 'Zap',
    color: '#5B6472',
    desc: 'Uninterrupted focus without notifications'
  },
  {
    name: 'Evening Digital Detox',
    category: 'Mindfulness',
    icon: 'BedDouble',
    color: '#526B5D',
    desc: 'Screens off 45 mins before bedtime'
  },
  {
    name: "Daily Du'a & Muhasabah",
    category: 'Spiritual',
    icon: 'Sparkles',
    color: '#2A6F6D',
    desc: 'Quiet supplication and evening self-reflection'
  }
];

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  onClose,
  onSaveHabit,
  onDeleteHabit,
  onArchiveHabit,
  initialHabit
}) => {
  const titleId = useId();
  const [name, setName] = useState(initialHabit?.name ?? '');
  const [description, setDescription] = useState(initialHabit?.description ?? '');
  const [category, setCategory] = useState<HabitCategory>(initialHabit?.category ?? 'Spiritual');
  const [frequency, setFrequency] = useState<HabitFrequency>(initialHabit?.frequency ?? 'daily');
  const [targetPerMonthInput, setTargetPerMonthInput] = useState(
    initialHabit?.targetPerMonth ? String(initialHabit.targetPerMonth) : ''
  );
  const [color, setColor] = useState(initialHabit?.color ?? '#8A6427');
  const [icon, setIcon] = useState(initialHabit?.icon ?? 'Sparkles');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedTarget = Number(targetPerMonthInput);
    const targetPerMonth =
      !initialHabit?.isSalah &&
      targetPerMonthInput.trim() !== '' &&
      Number.isFinite(parsedTarget) &&
      parsedTarget >= 1
        ? Math.min(31, Math.round(parsedTarget))
        : undefined;

    const isSalahHabit = Boolean(initialHabit?.isSalah);
    const newHabit: Habit = {
      id: initialHabit ? initialHabit.id : `habit-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      category: isSalahHabit ? 'Spiritual' : category,
      frequency: isSalahHabit ? 'daily' : frequency,
      targetPerMonth,
      color,
      icon,
      isSalah: isSalahHabit,
      archived: initialHabit?.archived || false,
      createdAt: initialHabit?.createdAt || new Date().toISOString()
    };

    onSaveHabit(newHabit);
    onClose();
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setName(preset.name);
    setDescription(preset.desc);
    setCategory(preset.category);
    setColor(preset.color);
    setIcon(preset.icon);
  };

  return (
    <>
      <Dialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} maxWidthClass="max-w-xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-rule flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: color }}
            />
            <div>
              <h3 id={titleId} className="text-base font-medium text-ink">
                {initialHabit ? 'Edit Habit' : 'New Habit'}
              </h3>
              <p className="text-xs text-ink-muted">
                Set your intention, rhythm, and color
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close habit dialog"
            className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-subtle transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {!initialHabit && (
            <div className="space-y-2">
              <span className="block font-mono text-[10px] font-medium text-ink-faint uppercase tracking-wider">
                Starter Intentions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="px-2.5 py-1.5 rounded-md border border-rule bg-surface-subtle/50 hover:border-rule-strong hover:text-ink text-xs font-medium text-ink-muted inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="habit-name-input"
                className="block text-xs font-medium text-ink"
              >
                Habit Name
              </label>
              <input
                id="habit-name-input"
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Morning Quran Recitation, 30-min Walk"
                className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface text-ink placeholder:text-ink-faint text-sm focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="habit-desc-input"
                className="block text-xs font-medium text-ink"
              >
                Intention / Note <span className="text-ink-faint font-normal">(optional)</span>
              </label>
              <input
                id="habit-desc-input"
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g. Read 1 Rub' al-Hizb (~2.5 pages) after Fajr"
                className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface text-ink placeholder:text-ink-faint text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="habit-category-select"
                className="block text-xs font-medium text-ink"
              >
                Category
              </label>
              <select
                id="habit-category-select"
                value={initialHabit?.isSalah ? 'Spiritual' : category}
                disabled={Boolean(initialHabit?.isSalah)}
                onChange={e => setCategory(e.target.value as HabitCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface text-ink text-sm focus:outline-none focus:border-accent disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="habit-frequency-select"
                className="block text-xs font-medium text-ink"
              >
                Rhythm
              </label>
              <select
                id="habit-frequency-select"
                value={initialHabit?.isSalah ? 'daily' : frequency}
                disabled={Boolean(initialHabit?.isSalah)}
                onChange={e => setFrequency(e.target.value as HabitFrequency)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface text-ink text-sm focus:outline-none focus:border-accent disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="daily">Every Day (Daily)</option>
                <option value="weekdays">Weekdays Only (Mon–Fri)</option>
                <option value="weekends">Weekends Only (Sat–Sun)</option>
                <option value="flexible">Flexible / Custom Monthly Goal</option>
              </select>
              {initialHabit?.isSalah && (
                <p className="text-[11px] text-ink-faint">Obligatory daily prayers</p>
              )}
            </div>
          </div>

          {!initialHabit?.isSalah && (
            <div className="space-y-2">
              <label
                htmlFor="habit-target-input"
                className="block text-xs font-medium text-ink"
              >
                Monthly Target Days{' '}
                <span className="text-ink-faint font-normal">
                  ({frequency === 'flexible' ? 'recommended for flexible rhythm' : 'optional override, 1–31'})
                </span>
              </label>
              <input
                id="habit-target-input"
                type="number"
                min={1}
                max={31}
                inputMode="numeric"
                value={targetPerMonthInput}
                onChange={e => setTargetPerMonthInput(e.target.value)}
                placeholder={frequency === 'flexible' ? 'e.g. 12 days per month' : 'Leave blank to use rhythm'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-rule bg-surface text-ink placeholder:text-ink-faint text-sm font-mono tabular-nums focus:outline-none focus:border-accent"
              />
            </div>
          )}

          {/* Mineral Marker Swatch */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">
              Color
            </span>
            <div className="flex flex-wrap gap-2">
              {MINERAL_SWATCHES.map(c => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  aria-label={c.label}
                  aria-pressed={color.toLowerCase() === c.hex.toLowerCase()}
                  title={c.label}
                  className={`w-7 h-7 rounded-md transition-transform flex items-center justify-center text-white ${
                    color.toLowerCase() === c.hex.toLowerCase()
                      ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface scale-105'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {color.toLowerCase() === c.hex.toLowerCase() && (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Icon Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">
              Symbol
            </span>
            <div className="grid grid-cols-8 gap-1.5 p-2.5 bg-surface-subtle/50 rounded-lg border border-rule max-h-32 overflow-y-auto">
              {AVAILABLE_ICONS.map(iconKey => (
                <button
                  key={iconKey}
                  type="button"
                  aria-label={`Select ${iconKey} icon`}
                  aria-pressed={icon === iconKey}
                  onClick={() => setIcon(iconKey)}
                  className={`p-2 rounded-md flex items-center justify-center transition-colors ${
                    icon === iconKey
                      ? 'bg-surface text-accent ring-1 ring-accent'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <IconRenderer name={iconKey} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
            {initialHabit && !initialHabit.isSalah ? (
              <div className="flex items-center gap-1.5">
                {onArchiveHabit && (
                  <button
                    type="button"
                    onClick={() => {
                      onArchiveHabit(initialHabit.id, !initialHabit.archived);
                      onClose();
                    }}
                    className="px-3 py-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>{initialHabit.archived ? 'Restore' : 'Archive'}</span>
                  </button>
                )}
                {onDeleteHabit && (
                  <button
                    type="button"
                    onClick={() => setIsDeleteConfirmOpen(true)}
                    className="px-3 py-2 rounded-lg text-missed hover:bg-missed-soft text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-rule bg-surface text-ink-muted hover:text-ink hover:border-rule-strong text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-all active:scale-[0.98]"
              >
                {initialHabit ? 'Save Changes' : 'Create Habit'}
              </button>
            </div>
          </div>
        </form>
      </Dialog>

      {initialHabit && onDeleteHabit && (
        <ConfirmDialog
          isOpen={isDeleteConfirmOpen}
          title={`Delete "${initialHabit.name}"?`}
          description="This removes the habit and its logged history from your journal. This action cannot be undone."
          confirmLabel="Delete Habit"
          tone="danger"
          onConfirm={() => {
            onDeleteHabit(initialHabit.id);
            onClose();
          }}
          onCancel={() => setIsDeleteConfirmOpen(false)}
        />
      )}
    </>
  );
};
