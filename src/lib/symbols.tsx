import React from 'react';
import type { BookId, ItemId, PotionId, SymbolId } from '../types/game';

export const SYMBOL_ORDER: SymbolId[] = [
  'moon',
  'sun',
  'scales',
  'key',
  'owl',
  'hourglass',
  'serpent',
  'crown',
];

export const SYMBOL_LABELS: Record<SymbolId, string> = {
  moon: 'Hilal',
  sun: 'Güneş',
  scales: 'Terazi',
  key: 'Anahtar',
  owl: 'Baykuş',
  hourglass: 'Kum Saati',
  serpent: 'Yılan',
  crown: 'Taç',
};

interface SymbolIconProps {
  id: SymbolId;
  size?: number;
  className?: string;
}

export const ManorSymbolIcon: React.FC<SymbolIconProps> = ({ id, size = 24, className }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    role: 'img' as const,
    'aria-label': SYMBOL_LABELS[id],
  };

  switch (id) {
    case 'moon':
      return (
        <svg {...common}>
          <path d="M21.5 22.8A9.5 9.5 0 0 1 11.2 6.5a8.8 8.8 0 1 0 10.3 16.3Z" />
          <circle cx="20.5" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="16" cy="16" r="5" />
          <path d="M16 4v3.5M16 24.5V28M4 16h3.5M24.5 16H28M7.5 7.5l2.5 2.5M22 22l2.5 2.5M24.5 7.5L22 10M10 22l-2.5 2.5" />
        </svg>
      );
    case 'scales':
      return (
        <svg {...common}>
          <path d="M16 5v22M10 27h12M6 10h20" />
          <path d="M6 10l-3 8h6l-3-8ZM26 10l-3 8h6l-3-8Z" />
        </svg>
      );
    case 'key':
      return (
        <svg {...common}>
          <circle cx="10.5" cy="16" r="5" />
          <path d="M15.5 16H28M23 16v4M26.5 16v3" />
          <circle cx="10.5" cy="16" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'owl':
      return (
        <svg {...common}>
          <path d="M9 11c0-3 3.2-5 7-5s7 2 7 5v8a7 7 0 0 1-14 0v-8Z" />
          <path d="M8.5 7.5L11.5 9M23.5 7.5L20.5 9" />
          <circle cx="13" cy="13.5" r="2.2" />
          <circle cx="19" cy="13.5" r="2.2" />
          <path d="M16 15.5l-1.5 2.2h3L16 15.5Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg {...common}>
          <path d="M9 5h14M9 27h14" />
          <path d="M10.5 5c0 6 5.5 8 5.5 11s-5.5 5-5.5 11M21.5 5c0 6-5.5 8-5.5 11s5.5 5 5.5 11" />
          <path d="M12.5 24h7" />
        </svg>
      );
    case 'serpent':
      return (
        <svg {...common}>
          <path d="M10 25c0-4 12-4 12-9s-12-5-12-9c0-2 2-3 5-3 2.5 0 4 1 4.5 2.5" />
          <path d="M19.5 6.5l3-.8M19.5 6.5l2.5 1.7" />
          <circle cx="16.5" cy="5.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M5 23l2-12 5.5 5.5L16 8l3.5 8.5L25 11l2 12H5Z" />
          <path d="M5 26h22" />
        </svg>
      );
  }
};

export const POTION_META: Record<PotionId, { label: string; color: string; liquid: string }> = {
  emerald: { label: 'Zümrüt Özü', color: '#4c9978', liquid: '#357a5d' },
  amber: { label: 'Kehribar Yağı', color: '#d49539', liquid: '#b5741d' },
  ruby: { label: 'Yakut Damlası', color: '#b53f4d', liquid: '#8c2834' },
  sapphire: { label: 'Safir Suyu', color: '#4379a3', liquid: '#2c587a' },
  obsidian: { label: 'Obsidyen Külü', color: '#565252', liquid: '#2b2828' },
};

export const FlaskIcon: React.FC<{ id: PotionId; size?: number }> = ({ id, size = 34 }) => {
  const meta = POTION_META[id];
  return (
    <svg width={size} height={size} viewBox="0 0 36 40" fill="none" aria-label={meta.label}>
      <path d="M14 4h8M15 4v10L7.5 29a4.5 4.5 0 0 0 4 6.5h13a4.5 4.5 0 0 0 4-6.5L21 14V4" stroke="#d9c6a3" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.2 26h15.6l2 4a2.8 2.8 0 0 1-2.5 4h-14.6a2.8 2.8 0 0 1-2.5-4l2-4Z" fill={meta.liquid} />
      <ellipse cx="18" cy="26" rx="7.8" ry="1.8" fill={meta.color} />
    </svg>
  );
};

export const BOOK_META: Record<BookId, { label: string; subtitle: string; bg: string; stripe: string }> = {
  crimson: { label: 'Kızıl Cilt', subtitle: 'Kan & Mühür', bg: 'linear-gradient(135deg, #6e222b 0%, #441219 100%)', stripe: '#c89643' },
  emerald: { label: 'Zümrüt Cilt', subtitle: 'Bitki & İksir', bg: 'linear-gradient(135deg, #275749 0%, #16362d 100%)', stripe: '#c89643' },
  navy: { label: 'Lacivert Cilt', subtitle: 'Zaman & Yıldız', bg: 'linear-gradient(135deg, #233852 0%, #132030 100%)', stripe: '#c89643' },
  gold: { label: 'Altın Cilt', subtitle: 'Pirinç & Kilit', bg: 'linear-gradient(135deg, #8b6623 0%, #523b12 100%)', stripe: '#f0d290' },
};

export const ItemBadgeIcon: React.FC<{ id: ItemId; size?: number }> = ({ id, size = 18 }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  switch (id) {
    case 'red_lens':
      return (
        <svg {...props}>
          <circle cx="10.5" cy="10.5" r="5.5" fill="rgba(184, 63, 77, 0.45)" stroke="#dfba73" />
          <path d="M14.6 14.6L20 20" stroke="#dfba73" />
        </svg>
      );
    case 'acid_solvent':
      return (
        <svg {...props}>
          <path d="M9 3h6M10 3v5.5L5.5 17a3 3 0 0 0 2.7 4h7.6a3 3 0 0 0 2.7-4L14 8.5V3" />
          <path d="M7.5 15.5h9" stroke="#67ad97" />
        </svg>
      );
    case 'clock_key':
      return (
        <svg {...props}>
          <circle cx="12" cy="7" r="3.5" />
          <path d="M12 10.5V20M9 17h6" />
        </svg>
      );
    case 'silver_handle':
      return (
        <svg {...props}>
          <path d="M6 12h12M6 12a2.5 2.5 0 0 1 0-5h1.5M18 12v5" />
        </svg>
      );
    case 'crest_sun':
      return <ManorSymbolIcon id="sun" size={size} />;
    case 'crest_moon':
      return <ManorSymbolIcon id="moon" size={size} />;
    case 'crest_star':
      return (
        <svg {...props}>
          <path d="M12 3l2.4 6.2L21 9.8l-5 4.2 1.6 6.4L12 17l-5.6 3.4L8 14 3 9.8l6.6-.6L12 3Z" />
        </svg>
      );
  }
};
