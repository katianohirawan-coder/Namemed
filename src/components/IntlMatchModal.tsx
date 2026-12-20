import { X } from 'lucide-react';
import { useState } from 'react';
import type { IntlResolvedMatch, IntlSeriesScore } from '../types/international';
import { IntlTeamBadge } from './TeamLogo';

interface IntlMatchModalProps {
  match: IntlResolvedMatch;
  titlePrefix?: string;
  onSave: (score: IntlSeriesScore) => void;
  onClose: () => void;
}

export function IntlMatchModal({
  match,
  titlePrefix = '',
  onSave,
  onClose,
}: IntlMatchModalProps) {
  const maxWins =
    match.bestOf === 1
      ? 1
      : match.bestOf === 2
        ? 2
        : match.bestOf === 3
          ? 2
          : match.bestOf === 5
            ? 3
            : 4;
  const [topScore, setTopScore] = useState<string>(
    match.topScore !== null ? String(match.topScore) : ''
  );
  const [bottomScore, setBottomScore] = useState<string>(
    match.bottomScore !== null ? String(match.bottomScore) : ''
  );

  const presets: [number, number][] =
    match.bestOf === 1
      ? [
          [1, 0],
          [0, 1],
        ]
      : match.bestOf === 2
        ? [
            [2, 0],
            [1, 1],
            [0, 2],
          ]
        : match.bestOf === 3
          ? [
              [2, 0],
              [2, 1],
              [1, 2],
              [0, 2],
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
                [4, 0],
                [4, 1],
                [4, 2],
                [4, 3],
                [3, 4],
                [2, 4],
                [1, 4],
                [0, 4],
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
      aria-labelledby="intl-modal-title"
    >
      <div className="w-full max-w-md rounded-[6px] border border-[#3f434a] bg-[#1c1e23] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#34373d] bg-[#25282e] px-4 py-3">
          <h3 id="intl-modal-title" className="text-[14px] font-bold text-white">
            {titlePrefix ? `${titlePrefix} · ` : ''}
            {match.stageLabel} — Bo{match.bestOf}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded p-1 text-[#9ca3af] hover:bg-[#32363e] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-[4px] border border-[#34373d] bg-[#16181c] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                {match.topTeam ? (
                  <>
                    <IntlTeamBadge team={match.topTeam} size={22} />
                    <span className="truncate text-[13px] font-semibold text-white">
                      {match.topTeam.name}
                    </span>
                    <span className="text-[11px] text-[#8a9099]">{match.topTeam.region}</span>
                  </>
                ) : (
                  <span className="text-[12.5px] italic text-[#8a9099]">{match.topPlaceholder}</span>
                )}
              </div>
              <input
                type="number"
                min={0}
                max={maxWins}
                aria-label={`Skor ${match.topTeam?.name ?? match.topPlaceholder}`}
                value={topScore}
                onChange={(e) => setTopScore(e.target.value)}
                className="w-16 rounded-[3px] border border-[#3f434a] bg-[#22252b] px-2 py-1 text-center text-[13px] font-bold text-white tabular-nums focus:border-[#70b0ff] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-[4px] border border-[#34373d] bg-[#16181c] px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                {match.bottomTeam ? (
                  <>
                    <IntlTeamBadge team={match.bottomTeam} size={22} />
                    <span className="truncate text-[13px] font-semibold text-white">
                      {match.bottomTeam.name}
                    </span>
                    <span className="text-[11px] text-[#8a9099]">{match.bottomTeam.region}</span>
                  </>
                ) : (
                  <span className="text-[12.5px] italic text-[#8a9099]">
                    {match.bottomPlaceholder}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={0}
                max={maxWins}
                aria-label={`Skor ${match.bottomTeam?.name ?? match.bottomPlaceholder}`}
                value={bottomScore}
                onChange={(e) => setBottomScore(e.target.value)}
                className="w-16 rounded-[3px] border border-[#3f434a] bg-[#22252b] px-2 py-1 text-center text-[13px] font-bold text-white tabular-nums focus:border-[#70b0ff] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11.5px] font-medium text-[#9ca3af]">
              Pilih Cepat (Bo{match.bestOf})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map(([t, b]) => {
                const active = topScore === String(t) && bottomScore === String(b);
                const isDrawPreset = match.bestOf === 2 && t === 1 && b === 1;
                return (
                  <button
                    key={`${t}-${b}`}
                    type="button"
                    data-testid={`intl-preset-${t}-${b}`}
                    onClick={() => {
                      setTopScore(String(t));
                      setBottomScore(String(b));
                    }}
                    className={`rounded-[3px] border px-2.5 py-1 text-[12px] font-semibold tabular-nums transition-colors ${
                      active
                        ? isDrawPreset
                          ? 'border-[#eab308] bg-[#4f4214] text-white'
                          : 'border-[#70b0ff] bg-[#24344d] text-white'
                        : 'border-[#3a3d42] bg-[#23262c] text-[#d1d5db] hover:bg-[#2d3139]'
                    }`}
                  >
                    {isDrawPreset ? '1 - 1 (Seri)' : `${t} - ${b}`}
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
            data-testid="save-intl-btn"
            className="rounded-[3px] bg-[#1d781d] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#238d23]"
          >
            Simpan Skor
          </button>
        </div>
      </div>
    </div>
  );
}
