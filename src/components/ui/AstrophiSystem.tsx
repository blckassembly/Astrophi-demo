import React from 'react';

interface PanelProps {
  children: React.ReactNode;
  className?: string;
}

export const AstrophiPanel: React.FC<PanelProps> = ({ children, className = '' }) => (
  <section
    className={`rounded-3xl border border-[#12141a]/10 bg-white ${className}`}
  >
    {children}
  </section>
);

interface StatTileProps {
  label: string;
  value: string;
  hint?: React.ReactNode;
  accent?: 'default' | 'base' | 'violet';
}

export const AstrophiStatTile: React.FC<StatTileProps> = ({
  label,
  value,
  hint,
  accent = 'default',
}) => {
  const valueColor =
    accent === 'base'
      ? 'text-[#0052FF]'
      : accent === 'violet'
        ? 'text-[#6c4dff]'
        : 'text-[#12141a]';

  return (
    <div className="rounded-2xl border border-[#12141a]/10 bg-white p-5">
      <div className="text-xs font-medium text-[#12141a]/60">{label}</div>
      <div className={`font-serif text-3xl font-semibold tracking-tight tabular-nums mt-2 ${valueColor}`}>
        {value}
      </div>
      {hint && <div className="mt-2 text-xs text-[#12141a]/60">{hint}</div>}
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ink' | 'base' | 'lime' | 'outline' | 'danger';
  size?: 'sm' | 'md';
}

export const AstrophiButton: React.FC<ButtonProps> = ({
  variant = 'ink',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    ink: 'bg-[#12141a] text-white hover:bg-[#1e222c]',
    base: 'bg-[#0052FF] text-white hover:bg-blue-700',
    lime: 'bg-[#c4f968] text-[#12141a] hover:brightness-95',
    outline: 'border border-[#12141a]/20 bg-white text-[#12141a] hover:bg-[#faf7f2]',
    danger: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-4 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-xs',
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6c4dff] ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

interface SegmentedTabsProps<T extends string> {
  items: { key: T; label: string }[];
  activeKey: T;
  onChange: (key: T) => void;
}

export function AstrophiSegmentedTabs<T extends string>({
  items,
  activeKey,
  onChange,
}: SegmentedTabsProps<T>) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#faf7f2] border border-[#12141a]/10 overflow-x-auto max-w-full">
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-[#12141a] text-white'
                : 'text-[#12141a]/65 hover:text-[#12141a]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export const AstrophiWordmark: React.FC = () => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="26" height="26" rx="8" fill="#12141a" />
      <path d="M13 6L18.6 18.5H15.6L13 12.2L10.4 18.5H7.4L13 6Z" fill="#fcfaf6" />
      <circle cx="13" cy="17.2" r="1.5" fill="#c4f968" />
    </svg>
    <span className="font-display text-sm font-extrabold tracking-[0.22em] text-[#12141a]">
      ASTROPHI
    </span>
  </span>
);
