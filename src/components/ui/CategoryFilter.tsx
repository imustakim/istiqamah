import React from 'react';
import { HabitCategory } from '../../types';

interface CategoryFilterProps {
  categories: readonly HabitCategory[];
  filterCategory: string;
  totalHabitsCount: number;
  onFilterChange: (category: string) => void;
  className?: string;
}

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  categories,
  filterCategory,
  totalHabitsCount,
  onFilterChange,
  className = 'gap-3'
}) => {
  if (categories.length <= 1) return null;

  return (
    <div
      role="group"
      aria-label="Filter habits by category"
      className={`flex items-center overflow-x-auto no-scrollbar text-xs pb-0.5 ${className}`}
    >
      <button
        type="button"
        aria-pressed={filterCategory === 'all'}
        onClick={() => onFilterChange('all')}
        className={`whitespace-nowrap touch-manipulation transition-colors ${
          filterCategory === 'all'
            ? 'text-ink font-medium underline underline-offset-4 decoration-accent'
            : 'text-ink-faint hover:text-ink-muted'
        }`}
      >
        All ({totalHabitsCount})
      </button>
      {categories.map(cat => (
        <button
          key={cat}
          type="button"
          aria-pressed={filterCategory === cat}
          onClick={() => onFilterChange(cat)}
          className={`whitespace-nowrap touch-manipulation transition-colors ${
            filterCategory === cat
              ? 'text-ink font-medium underline underline-offset-4 decoration-accent'
              : 'text-ink-faint hover:text-ink-muted'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
};
