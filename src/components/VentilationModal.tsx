import React, { useState } from 'react';
import { ItemBadgeIcon } from '../lib/symbols';
import { ROOM_ORDER, type GameStateSnapshot, type ItemId, type RoomId } from '../types/game';

interface VentilationModalProps {
  open: boolean;
  activeRoom: RoomId;
  state: GameStateSnapshot;
  onClose: () => void;
  onSendItem: (itemId: ItemId, fromRoom: RoomId, toRoom: RoomId) => void;
  onClaimItem: (transferId: string, roomId: RoomId) => void;
}

export const VentilationModal: React.FC<VentilationModalProps> = ({
  open,
  activeRoom,
  state,
  onClose,
  onSendItem,
  onClaimItem,
}) => {
  const defaultTarget = ROOM_ORDER.find((r) => r !== activeRoom) || 'cellar';
  const [targetMap, setTargetMap] = useState<Partial<Record<ItemId, RoomId>>>({});

  if (!open) return null;

  const inventory = state.roomInventories[activeRoom] || [];
  const otherRooms = ROOM_ORDER.filter((r) => r !== activeRoom);
  const inboxHere = state.ventInbox[activeRoom] || [];

  const getOccupants = (rid: RoomId) => {
    const names = state.players
      .filter((p) => p.assignedRooms.includes(rid))
      .map((p) => p.nickname);
    return names.length > 0 ? names.join(', ') : 'Boş';
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Pirinç Havalandırma Hattı"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-frame">
        <div className="modal-header">
          <div>
            <h3>Pirinç Havalandırma Hattı</h3>
            <p className="modal-header-sub">
              {state.roomMeta[activeRoom].name} • Odalar arası eşya aktarımı
            </p>
          </div>
          <button
            id="btn-close-vent-modal"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            Kapat
          </button>
        </div>

        <div className="modal-body">
          {/* Gelen Eşyalar */}
          <div className="vent-section">
            <h4>Gelen Çekmece ({inboxHere.length})</h4>
            {inboxHere.length === 0 ? (
              <p className="modal-intro" style={{ fontSize: '0.84rem' }}>
                Şu an {state.roomMeta[activeRoom].name} havalandırmasında bekleyen eşya yok.
              </p>
            ) : (
              inboxHere.map((entry) => {
                const item = state.itemsMeta[entry.itemId];
                return (
                  <div key={entry.id} className="vent-item-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <ItemBadgeIcon id={entry.itemId} size={20} />
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>
                          {item?.name ?? entry.itemId}
                        </strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {state.roomMeta[entry.fromRoom].name} • Gönderen: {entry.sentByName}
                        </div>
                      </div>
                    </div>
                    <button
                      id={`btn-vent-claim-${entry.itemId}`}
                      type="button"
                      className="btn btn-verdigris btn-sm"
                      onClick={() => onClaimItem(entry.id, activeRoom)}
                    >
                      Teslim Al
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Yoldaki Eşyalar */}
          {state.inTransit.length > 0 && (
            <div className="vent-section">
              <h4>Boru Hattında İlerleyenler ({state.inTransit.length})</h4>
              {state.inTransit.map((entry) => (
                <div key={entry.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                    <span>
                      <strong>{state.itemsMeta[entry.itemId]?.name ?? entry.itemId}</strong> —{' '}
                      {state.roomMeta[entry.fromRoom].name} → {state.roomMeta[entry.toRoom].name}
                    </span>
                    <span style={{ color: 'var(--brass-bright)' }}>İletiliyor…</span>
                  </div>
                  <div className="vent-transit-bar">
                    <div className="vent-transit-fill" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Gönderme Paneli */}
          <div className="vent-section">
            <h4>{state.roomMeta[activeRoom].name} Envanterinden Gönder</h4>
            {inventory.length === 0 ? (
              <p className="modal-intro" style={{ fontSize: '0.84rem' }}>
                Gönderilecek eşya bulunmuyor.
              </p>
            ) : (
              inventory.map((itemId) => {
                const item = state.itemsMeta[itemId];
                const suggested =
                  item?.usableIn && item.usableIn !== activeRoom
                    ? item.usableIn
                    : defaultTarget;
                const target = targetMap[itemId] || suggested;
                return (
                  <div key={itemId} className="vent-item-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <ItemBadgeIcon id={itemId} size={20} />
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{item?.name ?? itemId}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Önerilen oda: {state.roomMeta[item?.usableIn || target].name}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <select
                        id={`select-vent-target-${itemId}`}
                        className="field-select"
                        style={{ width: 'auto', padding: '0.38rem 0.6rem', fontSize: '0.8rem' }}
                        value={target}
                        onChange={(e) =>
                          setTargetMap((prev) => ({
                            ...prev,
                            [itemId]: e.target.value as RoomId,
                          }))
                        }
                      >
                        {otherRooms.map((rid) => (
                          <option key={rid} value={rid}>
                            {state.roomMeta[rid].name} ({getOccupants(rid)})
                          </option>
                        ))}
                      </select>
                      <button
                        id={`btn-vent-send-${itemId}`}
                        type="button"
                        className="btn btn-brass btn-sm"
                        onClick={() => onSendItem(itemId, activeRoom, target)}
                      >
                        Gönder
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
