export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatEventTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function getDateStub(iso: string): { month: string; day: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(date.getDate()).padStart(2, '0')
  };
}

export function isPastDate(iso: string): boolean {
  return Date.parse(iso) <= Date.now();
}

export interface CategoryTheme {
  gradient: string;
  badge: string;
  label: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  concert: {
    gradient: 'from-violet-600/80 via-fuchsia-600/60 to-amber-500/60',
    badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/30',
    label: 'Concert'
  },
  conference: {
    gradient: 'from-sky-600/80 via-indigo-600/65 to-cyan-500/50',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    label: 'Conference'
  },
  sports: {
    gradient: 'from-emerald-600/80 via-teal-600/60 to-lime-500/50',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
    label: 'Sports'
  },
  theatre: {
    gradient: 'from-rose-600/80 via-amber-600/60 to-orange-500/50',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
    label: 'Theatre'
  }
};

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  return (
    CATEGORY_THEMES[key] ?? {
      gradient: 'from-indigo-600/80 via-purple-600/60 to-amber-500/50',
      badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
      label: category.charAt(0).toUpperCase() + category.slice(1)
    }
  );
}
