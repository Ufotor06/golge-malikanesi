import React, { useState } from 'react';
import type { HintPayload } from '../types/game';

interface HintModalProps {
  open: boolean;
  lastHint: HintPayload | null;
  hintsUsed: number;
  onClose: () => void;
  onRequestHint: (tier: 1 | 2 | 3) => void;
}

export const HintModal: React.FC<HintModalProps> = ({
  open,
  lastHint,
  hintsUsed,
  onClose,
  onRequestHint,
}) => {
  const [selectedTier, setSelectedTier] = useState<1 | 2 | 3>(1);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Kademeli İpucu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-frame narrow">
        <div className="modal-header">
          <div>
            <h3>Malikane İpucu Defteri</h3>
            <p className="modal-header-sub">
              Şu ana kadar kullanılan ipucu: {hintsUsed}
            </p>
          </div>
          <button
            id="btn-close-hint-modal"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            Kapat
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-intro">
            Takıldığınız sonraki adım için üç kademeli rehberlik alabilirsiniz.
            Yüksek kademeler daha açık yanıt içerir.
          </p>

          <div className="hint-tier-tabs">
            {([1, 2, 3] as const).map((tier) => (
              <button
                key={tier}
                id={`btn-hint-tier-${tier}`}
                type="button"
                className={`btn btn-sm ${selectedTier === tier ? 'btn-brass' : ''}`}
                onClick={() => setSelectedTier(tier)}
              >
                {tier === 1 ? '1. Hafif İpucu' : tier === 2 ? '2. Açık Yön' : '3. Ayrıntılı Yöntem'}
              </button>
            ))}
          </div>

          <button
            id="btn-request-hint"
            type="button"
            className="btn btn-verdigris btn-block"
            onClick={() => onRequestHint(selectedTier)}
          >
            {selectedTier}. Kademe İpucunu Aç
          </button>

          {lastHint && (
            <div className="parchment-card" style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{lastHint.title}</h4>
                <span className="wax-badge">Kademe {lastHint.tier}</span>
              </div>
              <p className="notebook-entry-text">{lastHint.message}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
