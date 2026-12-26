import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  getStandaloneBrowserUrl,
  isEmbeddedContext,
  saveEscapeRecord,
  signInWithGoogle,
} from '../lib/firebase';
import {
  DIFFICULTY_META,
  formatDuration,
  type GameStateSnapshot,
} from '../types/game';

interface VictoryModalProps {
  state: GameStateSnapshot;
  user: User | null;
  onRestart: () => void;
  onOpenLeaderboard: () => void;
  onLeaveRoom: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  state,
  user,
  onRestart,
  onOpenLeaderboard,
  onLeaveRoom,
}) => {
  const defaultTeam =
    state.players.length > 1
      ? `Ekip ${state.players[0].nickname}`
      : state.players[0]?.nickname || 'Gölge Kaşifleri';
  const [teamName, setTeamName] = useState(defaultTeam.slice(0, 40));
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsBrowserLink, setNeedsBrowserLink] = useState(isEmbeddedContext());

  if (state.status !== 'escaped' && state.status !== 'timeout') {
    return null;
  }

  const isTimeout = state.status === 'timeout';
  const duration = Math.max(
    10,
    Math.min(86400, Math.round(state.durationSeconds ?? state.timeLimitSeconds ?? 60))
  );

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = teamName.trim();
    if (trimmed.length < 2 || trimmed.length > 40) {
      setError('Ekip adı 2 ile 40 karakter arasında olmalıdır.');
      return;
    }

    setSaving(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        const signInResult = await signInWithGoogle();
        if (!signInResult.user) {
          setNeedsBrowserLink(signInResult.needsExternalBrowser);
          setError(signInResult.errorMessage || 'Giriş tamamlanamadı.');
          setSaving(false);
          return;
        }
        currentUser = signInResult.user;
      }

      const id = await saveEscapeRecord({
        teamName: trimmed,
        playerNames: state.players.map((p) => p.nickname),
        playerCount: state.players.length,
        mode: state.mode,
        difficulty: state.difficulty,
        durationSeconds: duration,
        timeLimitSeconds: state.timeLimitSeconds,
        hintsUsed: state.hintsUsed,
        itemsTransferred: state.itemsTransferred,
        isPublic,
      });
      setSavedId(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Rekor kaydedilirken bir hata oluştu.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={isTimeout ? 'Süre Doldu' : 'Kaçış Başarılı'}>
      <div className="modal-frame">
        <div className="modal-header">
          <div>
            <h3>{isTimeout ? 'Gece Yarısı Çanı Çaldı' : 'Malikaneden Kaçtınız!'}</h3>
            <p className="modal-header-sub">
              {isTimeout
                ? 'Süre doldu ve demir kapı mühürlendi.'
                : `1894 • ${DIFFICULTY_META[state.difficulty].label} Zorlukta Tamamlandı`}
            </p>
          </div>
          <span className={isTimeout ? 'wax-badge' : 'verdigris-badge'}>
            {isTimeout ? 'Başarısız' : 'Kaçış Tamam'}
          </span>
        </div>

        <div className="modal-body">
          <div className="summary-stats">
            <div className="summary-stat">
              <strong>{formatDuration(duration)}</strong>
              <span>Toplam Süre</span>
            </div>
            <div className="summary-stat">
              <strong>{state.hintsUsed}</strong>
              <span>Kullanılan İpucu</span>
            </div>
            <div className="summary-stat">
              <strong>{state.itemsTransferred}</strong>
              <span>Havalandırma Aktarımı</span>
            </div>
          </div>

          <p className="modal-intro" style={{ textAlign: 'center' }}>
            Ekip: <strong>{state.players.map((p) => p.nickname).join(', ')}</strong>
          </p>

          {!isTimeout && (
            savedId ? (
              <div className="puzzle-feedback ok">
                Kaçış rekorunuz kaydedildi! Liderlik tablosundan görüntüleyebilir,
                gizlilik ayarını veya ekip adını dilediğiniz zaman güncelleyebilirsiniz.
              </div>
            ) : (
              <form
                id="form-save-escape-record"
                className="vent-section"
                onSubmit={handleSaveRecord}
              >
                <h4>Kaçış Rekorunu Kaydet</h4>
                <div>
                  <label className="field-label" htmlFor="input-team-name">
                    Ekip Adı (2–40 karakter)
                  </label>
                  <input
                    id="input-team-name"
                    type="text"
                    className="field-input"
                    minLength={2}
                    maxLength={40}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Örn. Gece Kaşifleri"
                  />
                </div>
                <label className="checkbox-row">
                  <input
                    id="checkbox-record-public"
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  <span>Herkese açık "En Hızlı Kaçışlar" listesinde görünsün</span>
                </label>

                {!user && (
                  <p className="modal-intro" style={{ fontSize: '0.8rem' }}>
                    Kayıt düğmesine bastığınızda <strong>Google ile Giriş Yap</strong> penceresi açılacaktır.
                  </p>
                )}

                {error && <div className="puzzle-feedback err">{error}</div>}
                {needsBrowserLink && !user && (
                  <a
                    href={getStandaloneBrowserUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fallback-browser-link"
                  >
                    Tarayıcıda Aç ve Giriş Yap
                  </a>
                )}

                <button
                  id="btn-save-escape-record"
                  type="submit"
                  className="btn btn-brass"
                  disabled={saving}
                >
                  {saving ? 'Kaydediliyor…' : 'Kaçış Rekorunu Kaydet'}
                </button>
              </form>
            )
          )}
        </div>

        <div className="modal-footer">
          <button
            id="btn-victory-leaderboard"
            type="button"
            className="btn btn-ghost"
            onClick={onOpenLeaderboard}
          >
            Liderlik Tablosu
          </button>
          <button
            id="btn-victory-leave"
            type="button"
            className="btn btn-ghost"
            onClick={onLeaveRoom}
          >
            Lobiye Dön
          </button>
          {state.isHost && (
            <button
              id="btn-restart-game"
              type="button"
              className="btn btn-verdigris"
              onClick={onRestart}
            >
              {isTimeout ? 'Yeniden Dene' : 'Yeni Oturum Başlat'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
