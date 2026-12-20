import { X } from 'lucide-react';
import { useState } from 'react';
import type { PlayoffScore, ResolvedPlayoffMatch } from '../types/mpl';
import { TeamLogo } from './TeamLogo';

interface PlayoffMatchModalProps {
  match: ResolvedPlayoffMatch;
  onSave: (score: PlayoffScore) => void;
  onClose: () => void;
}

export function PlayoffMatchModal({ match, onSave, onClose }: PlayoffMatchModalProps) {
  const maxWins = match.bestOf === 7 ? 4 : match.bestOf === 5 ? 3 : 2;
  const [topScore, setTopScore] = useState<string>(
    match.topScore !== null ? String(match.topScore) : ''
  );
  const [bottomScore, setBottomScore] = useState<string>(
    match.bottomScore !== null ? String(match.bottomScore) : ''
  );

  // Quick presets for Bo3, Bo5, or Bo7
  const presets: [number, number][] =
    match.bestOf === 7
      ? [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [3, 4],
          [2, 4],
          [1, 4],
          [0, 4],
        ]
      : match.bestOf === 5
        ? [
            [3, 0],
            [3, 1],
            [3, 2],
            [2, 3],
            [1, 3],
            [0, 3],
          ]
        : [
            [2, 0],
            [2, 1],
            [1, 2],
            [0, 2],
          ];

  const handleSave = () => {
    if (topScore.trim() === '' || bottomScore.trim() === '') {
      onSave({ topScore: null, bottomScore: null });
      onClose();
      return;
    }
    const t = Math.max(0, Math.min(maxWins, Number(topScore)));
    const b = Math.max(0, Math.min(maxWins, Number(bottomScore)));
    if (Number.isNaN(t) || Number.isNaN(b)) return;
    onSave({ topScore: t, bottomScore: b });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playoff-modal-title"
    >
      <div className="w-full max-w-md rounded-[6px] border border-[#3f434a] bg-[#1c1e23] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#34373d] bg-[#25282e] px-4 py-3">
          <h3 id="playoff-modal-title" className="text-[14px] font-bold text-white">
            {match.roundLabel} — Best of {match.bestOf}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal playoff"
            className="rounded p-1 text-[#9ca3af] hover:bg-[#32363e] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Team Inputs */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-[4px] border border-[#34373d] bg-[#16181c] px-3 py-2">
              <div className="flex items-center gap-2">
                {match.topTeam ? (
                  <>
                    <TeamLogo teamId={match.topTeam.id} size={22} />
                    <span className="text-[13px] font-semibold text-white">
                      {match.topTeam.name}
                    </span>
                  </>
                ) : (
                  <span className="text-[12.5px] italic text-[#8a9099]">{match.topSeedLabel}</span>
                )}
              </div>
              <input
                type="number"
                min={0}
                max={maxWins}
                aria-label={`Skor ${match.topTeam?.name ?? match.topSeedLabel}`}
                value={topScore}
                onChange={(e) => setTopScore(e.target.value)}
                className="w-16 rounded-[3px] border border-[#3f434a] bg-[#22252b] px-2 py-1 text-center text-[13px] font-bold text-white tabular-nums focus:border-[#70b0ff] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-[4px] border border-[#34373d] bg-[#16181c] px-3 py-2">
              <div className="flex items-center gap-2">
                {match.bottomTeam ? (
                  <>
                    <TeamLogo teamId={match.bottomTeam.id} size={22} />
                    <span className="text-[13px] font-semibold text-white">
                      {match.bottomTeam.name}
                    </span>
                  </>
                ) : (
                  <span className="text-[12.5px] italic text-[#8a9099]">
                    {match.bottomSeedLabel}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={0}
                max={maxWins}
                aria-label={`Skor ${match.bottomTeam?.name ?? match.bottomSeedLabel}`}
                value={bottomScore}
                onChange={(e) => setBottomScore(e.target.value)}
                className="w-16 rounded-[3px] border border-[#3f434a] bg-[#22252b] px-2 py-1 text-center text-[13px] font-bold text-white tabular-nums focus:border-[#70b0ff] focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Score Presets */}
          <div>
            <div className="mb-1.5 text-[11.5px] font-medium text-[#9ca3af]">
              Pilih Cepat (Bo{match.bestOf})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map(([t, b]) => {
                const active = topScore === String(t) && bottomScore === String(b);
                return (
                  <button
                    key={`${t}-${b}`}
                    type="button"
                    data-testid={`playoff-preset-${t}-${b}`}
                    onClick={() => {
                      setTopScore(String(t));
                      setBottomScore(String(b));
                    }}
                    className={`rounded-[3px] border px-2.5 py-1 text-[12px] font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-[#70b0ff] bg-[#24344d] text-white'
                        : 'border-[#3a3d42] bg-[#23262c] text-[#d1d5db] hover:bg-[#2d3139]'
                    }`}
                  >
                    {t} - {b}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setTopScore('');
                  setBottomScore('');
                }}
                className="rounded-[3px] border border-[#3a3d42] bg-[#23262c] px-2.5 py-1 text-[12px] text-[#9ca3af] hover:bg-[#2d3139] hover:text-white"
              >
                Kosongkan
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#34373d] bg-[#181a1e] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] border border-[#3f434a] bg-[#24272d] px-3.5 py-1.5 text-[12.5px] font-medium text-[#d1d5db] hover:bg-[#2f333b]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            data-testid="save-playoff-btn"
            className="rounded-[3px] bg-[#1d781d] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#238d23]"
          >
            Simpan Skor
          </button>
        </div>
      </div>
    </div>
  );
}
