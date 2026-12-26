import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  deleteEscapeRecord,
  getStandaloneBrowserUrl,
  isEmbeddedContext,
  signInWithGoogle,
  signOutUser,
  subscribePersonalRecords,
  subscribePublicLeaderboard,
  updateEscapeRecord,
  type EscapeRecord,
} from '../lib/firebase';
import { DIFFICULTY_META, formatDuration } from '../types/game';

interface LeaderboardModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  user,
  onClose,
}) => {
  const [tab, setTab] = useState<'public' | 'personal'>('public');
  const [publicRecords, setPublicRecords] = useState<EscapeRecord[]>([]);
  const [personalRecords, setPersonalRecords] = useState<EscapeRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsBrowserLink, setNeedsBrowserLink] = useState(isEmbeddedContext());
  const [signingIn, setSigningIn] = useState(false);

  // auth.currentUser null iken hiçbir Firestore sorgusu başlatılmaz
  useEffect(() => {
    if (!open || !user) {
      setPublicRecords([]);
      setPersonalRecords([]);
      return;
    }
    setError(null);
    const unsubPublic = subscribePublicLeaderboard(
      (rows) => setPublicRecords(rows),
      (err) => setError(err.message)
    );
    const unsubPersonal = subscribePersonalRecords(
      user.uid,
      (rows) => setPersonalRecords(rows),
      (err) => setError(err.message)
    );
    return () => {
      unsubPublic();
      unsubPersonal();
    };
  }, [open, user]);

  if (!open) return null;

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    const res = await signInWithGoogle();
    setSigningIn(false);
    if (!res.user) {
      setNeedsBrowserLink(res.needsExternalBrowser);
      setAuthError(res.errorMessage || 'Giriş tamamlanamadı.');
    }
  };

  const handleToggleVisibility = async (rec: EscapeRecord) => {
    try {
      await updateEscapeRecord(rec.id, { isPublic: !rec.isPublic });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Görünürlük güncellenemedi.');
    }
  };

  const handleDelete = async (rec: EscapeRecord) => {
    try {
      await deleteEscapeRecord(rec.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt silinemedi.');
    }
  };

  const rows = tab === 'public' ? publicRecords : personalRecords;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Liderlik Tablosu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-frame wide">
        <div className="modal-header">
          <div>
            <h3>Malikane Şeref Defteri</h3>
            <p className="modal-header-sub">
              En hızlı kaçışlar ve kişisel kayıt arşiviniz
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {user && (
              <button
                id="btn-leaderboard-signout"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void signOutUser()}
              >
                Çıkış Yap
              </button>
            )}
            <button
              id="btn-close-leaderboard"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
            >
              Kapat
            </button>
          </div>
        </div>

        <div className="modal-body">
          {!user ? (
            <div className="auth-banner">
              <p className="modal-intro" style={{ maxWidth: '460px' }}>
                En hızlı kaçış kayıtlarını görüntülemek ve kendi kaçış sürelerinizi
                arşivlemek için oturum açın.
              </p>
              <button
                id="btn-google-signin"
                type="button"
                className="btn btn-brass"
                disabled={signingIn}
                onClick={() => void handleSignIn()}
              >
                {signingIn ? 'Bağlanıyor…' : 'Google ile Giriş Yap'}
              </button>
              {authError && <div className="puzzle-feedback err">{authError}</div>}
              {needsBrowserLink && (
                <a
                  href={getStandaloneBrowserUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fallback-browser-link"
                >
                  Tarayıcıda Aç ve Giriş Yap
                </a>
              )}
            </div>
          ) : (
            <>
              <div className="leaderboard-tabs" role="tablist">
                <button
                  id="tab-leaderboard-public"
                  role="tab"
                  type="button"
                  aria-selected={tab === 'public'}
                  className={`btn btn-sm ${tab === 'public' ? 'btn-brass' : 'btn-ghost'}`}
                  onClick={() => setTab('public')}
                >
                  En Hızlı Kaçışlar ({publicRecords.length})
                </button>
                <button
                  id="tab-leaderboard-personal"
                  role="tab"
                  type="button"
                  aria-selected={tab === 'personal'}
                  className={`btn btn-sm ${tab === 'personal' ? 'btn-brass' : 'btn-ghost'}`}
                  onClick={() => setTab('personal')}
                >
                  Benim Kayıtlarım ({personalRecords.length})
                </button>
              </div>

              {error && <div className="puzzle-feedback err">{error}</div>}

              {rows.length === 0 ? (
                <p className="modal-intro" style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  {tab === 'public'
                    ? 'Henüz herkese açık bir kaçış kaydı yok.'
                    : 'Henüz kaydettiğiniz kişisel bir kaçış bulunmuyor.'}
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table className="leaderboard-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Ekip</th>
                        <th>Mod / Zorluk</th>
                        <th>Süre</th>
                        <th>İpucu</th>
                        {tab === 'personal' && <th>Görünürlük</th>}
                        {tab === 'personal' && <th>İşlem</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((rec, idx) => (
                        <tr key={rec.id}>
                          <td className="mono-cell">{idx + 1}</td>
                          <td>
                            <strong>{rec.teamName}</strong>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {rec.playerNames.join(', ')}
                            </div>
                          </td>
                          <td>
                            {rec.mode === 'solo' ? 'Tek' : 'Eşli'} •{' '}
                            {DIFFICULTY_META[rec.difficulty]?.label ?? rec.difficulty}
                          </td>
                          <td className="mono-cell">{formatDuration(rec.durationSeconds)}</td>
                          <td className="mono-cell">{rec.hintsUsed}</td>
                          {tab === 'personal' && (
                            <td>
                              <button
                                id={`btn-toggle-vis-${rec.id}`}
                                type="button"
                                className={`btn btn-sm ${rec.isPublic ? 'btn-verdigris' : 'btn-ghost'}`}
                                onClick={() => void handleToggleVisibility(rec)}
                              >
                                {rec.isPublic ? 'Herkese Açık' : 'Gizli'}
                              </button>
                            </td>
                          )}
                          {tab === 'personal' && (
                            <td>
                              <button
                                id={`btn-delete-rec-${rec.id}`}
                                type="button"
                                className="btn btn-burgundy btn-sm"
                                onClick={() => void handleDelete(rec)}
                              >
                                Sil
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
