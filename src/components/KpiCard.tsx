import React from 'react';

export type KpiAccentTone =
  | 'gold'
  | 'teal'
  | 'lavender'
  | 'rose'
  | 'periwinkle'
  | 'sage'
  | 'navy'
  | 'orange'
  | 'emerald'
  | 'crimson'
  | 'slate';

interface KpiCardProps {
  label: string;
  value: string;
  secondaryLine?: string;
  tertiaryLine?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: KpiAccentTone;
}

const ACCENT_MAP: Record<
  KpiAccentTone,
  {
    topBar: string;
    iconBox: string;
    hoverBorder: string;
    valueTint: string;
  }
> = {
  gold: {
    topBar: 'bg-[#D5BC87]/75',
    iconBox: 'border-[#D5BC87]/25 bg-[#D5BC87]/10 text-[#D5BC87]',
    hoverBorder: 'hover:border-[#D5BC87]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  teal: {
    topBar: 'bg-[#83B8B0]/75',
    iconBox: 'border-[#83B8B0]/25 bg-[#83B8B0]/10 text-[#83B8B0]',
    hoverBorder: 'hover:border-[#83B8B0]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  lavender: {
    topBar: 'bg-[#B8A6D9]/75',
    iconBox: 'border-[#B8A6D9]/25 bg-[#B8A6D9]/10 text-[#B8A6D9]',
    hoverBorder: 'hover:border-[#B8A6D9]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  rose: {
    topBar: 'bg-[#D9A6A6]/75',
    iconBox: 'border-[#D9A6A6]/25 bg-[#D9A6A6]/10 text-[#D9A6A6]',
    hoverBorder: 'hover:border-[#D9A6A6]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  periwinkle: {
    topBar: 'bg-[#9FB1D4]/75',
    iconBox: 'border-[#9FB1D4]/25 bg-[#9FB1D4]/10 text-[#9FB1D4]',
    hoverBorder: 'hover:border-[#9FB1D4]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  sage: {
    topBar: 'bg-[#A6C4AF]/75',
    iconBox: 'border-[#A6C4AF]/25 bg-[#A6C4AF]/10 text-[#A6C4AF]',
    hoverBorder: 'hover:border-[#A6C4AF]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  // Backwards-compatible aliases mapped to luxury muted tones
  navy: {
    topBar: 'bg-[#B8A6D9]/75',
    iconBox: 'border-[#B8A6D9]/25 bg-[#B8A6D9]/10 text-[#B8A6D9]',
    hoverBorder: 'hover:border-[#B8A6D9]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  orange: {
    topBar: 'bg-[#D5BC87]/75',
    iconBox: 'border-[#D5BC87]/25 bg-[#D5BC87]/10 text-[#D5BC87]',
    hoverBorder: 'hover:border-[#D5BC87]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  emerald: {
    topBar: 'bg-[#83B8B0]/75',
    iconBox: 'border-[#83B8B0]/25 bg-[#83B8B0]/10 text-[#83B8B0]',
    hoverBorder: 'hover:border-[#83B8B0]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  crimson: {
    topBar: 'bg-[#D9A6A6]/75',
    iconBox: 'border-[#D9A6A6]/25 bg-[#D9A6A6]/10 text-[#D9A6A6]',
    hoverBorder: 'hover:border-[#D9A6A6]/35',
    valueTint: 'text-[#F2F1F5]',
  },
  slate: {
    topBar: 'bg-[#9FB1D4]/75',
    iconBox: 'border-[#9FB1D4]/25 bg-[#9FB1D4]/10 text-[#9FB1D4]',
    hoverBorder: 'hover:border-[#9FB1D4]/35',
    valueTint: 'text-[#F2F1F5]',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  secondaryLine,
  tertiaryLine,
  icon: Icon,
  tone = 'gold',
}) => {
  const styles = ACCENT_MAP[tone];

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#292D36] p-4 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 ${styles.hoverBorder}`}
    >
      {/* Subtle 2px luxury accent hairline */}
      <div className={`absolute inset-x-0 top-0 h-[2px] ${styles.topBar}`} aria-hidden="true" />

      <div className="flex items-start justify-between gap-3 pt-0.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#A6A8B2]">
          {label}
        </p>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:scale-105 ${styles.iconBox}`}
        >
          <Icon className="h-4 w-4 stroke-[1.75]" />
        </div>
      </div>

      <div className="mt-3.5">
        <p className={`text-2xl font-bold tracking-tight tabular-nums ${styles.valueTint}`}>
          {value}
        </p>
        {secondaryLine && (
          <p className="mt-1.5 text-xs font-medium text-[#F2F1F5]/85 tabular-nums">
            {secondaryLine}
          </p>
        )}
        {tertiaryLine && (
          <p className="mt-0.5 text-[11px] text-[#A6A8B2] tabular-nums">{tertiaryLine}</p>
        )}
      </div>
    </div>
  );
};
