import { X } from 'lucide-react';
import { useState } from 'react';
import { ALL_TEAMS_MAP } from '../data/regionalData';
import type { LegScore, PairMatchup, RegionalSeriesMode, Team, TeamId } from '../types/mpl';
import { TeamLogo } from './TeamLogo';

interface MatchEditorModalProps {
  rowTeamId: TeamId;
  colTeamId: TeamId;
  pair: PairMatchup;
  teams?: Team[];
  seriesMode?: RegionalSeriesMode;
  onSave: (leg1: LegScore | null, leg2: LegScore | null) => void;
  onClose: () => void;
}

type PresetOption = '2-0' | '2-1' | '1-1' | '1-2' | '0-2' | 'unplayed';

function legToPreset(leg: LegScore | null, rowIsTeam1: boolean): PresetOption {
  if (!leg) return 'unplayed';
  const r = rowIsTeam1 ? leg.team1Games : leg.team2Games;
  const c = rowIsTeam1 ? leg.team2Games : leg.team1Games;
  if (r === 2 && c === 0) return '2-0';
  if (r === 2 && c === 1) return '2-1';
  if (r === 1 && c === 1) return '1-1';
  if (r === 1 && c === 2) return '1-2';
  if (r === 0 && c === 2) return '0-2';
  return 'unplayed';
}

function presetToLeg(preset: PresetOption, rowIsTeam1: boolean): LegScore | null {
  if (preset === 'unplayed') return null;
  const [r, c] = preset.split('-').map(Number);
  return rowIsTeam1 ? { team1Games: r, team2Games: c } : { team1Games: c, team2Games: r };
}

export function MatchEditorModal({
  rowTeamId,
  colTeamId,
  pair,
  teams,
  seriesMode = 'bo3',
  onSave,
  onClose,
}: MatchEditorModalProps) {
  const rowTeam = teams?.find((t) => t.id === rowTeamId) ?? ALL_TEAMS_MAP[rowTeamId];
  const colTeam = teams?.find((t) => t.id === colTeamId) ?? ALL_TEAMS_MAP[colTeamId];
  if (!rowTeam || !colTeam) return null;

  const rowIsTeam1 = pair.team1Id === rowTeamId;
  const isSingleMeeting = pair.meetings === 1 || pair.leg2Week === 0;
  const isBo2 = seriesMode === 'bo2';

  const [leg1Preset, setLeg1Preset] = useState<PresetOption>(() =>
    legToPreset(pair.leg1, rowIsTeam1)
  );
  const [leg2Preset, setLeg2Preset] = useState<PresetOption>(() =>
    legToPreset(pair.leg2, rowIsTeam1)
  );

  const options: { value: PresetOption; label: string; tone: string }[] = isBo2
    ? [
        { value: '2-0', label: '2 - 0', tone: 'win' },
        { value: '1-1', label: '1 - 1 (Seri)', tone: 'tie' },
        { value: '0-2', label: '0 - 2', tone: 'loss' },
        { value: 'unplayed', label: 'Belum Main', tone: 'neutral' },
      ]
    : [
        { value: '2-0', label: '2 - 0', tone: 'win' },
        { value: '2-1', label: '2 - 1', tone: 'win' },
        { value: '1-2', label: '1 - 2', tone: 'loss' },
        { value: '0-2', label: '0 - 2', tone: 'loss' },
        { value: 'unplayed', label: 'Belum Main', tone: 'neutral' },
      ];

  const handleSave = () => {
    onSave(
      presetToLeg(leg1Preset, rowIsTeam1),
      isSingleMeeting ? null : presetToLeg(leg2Preset, rowIsTeam1)
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-editor-title"
    >
      <div className="w-full max-w-md rounded-[6px] border border-[#3f434a] bg-[#1c1e23] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#34373d] bg-[#25282e] px-4 py-3">
          <h3 id="match-editor-title" className="text-[14px] font-bold text-white">
            Edit Hasil Pertandingan ({isBo2 ? 'Bo2 · Bisa Seri' : 'Bo3'})
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded p-1 text-[#9ca3af] hover:bg-[#32363e] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Matchup Banner */}
        <div className="flex items-center justify-between border-b border-[#2e3137] bg-[#17191d] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <TeamLogo teamId={rowTeam.id} size={26} />
            <div>
              <div className="text-[13.5px] font-semibold text-[#70b0ff]">{rowTeam.name}</div>
              <div className="text-[11px] text-[#9ca3af]">Skor kiri</div>
            </div>
          </div>
          <span className="text-[12px] font-bold text-[#6b7280]">VS</span>
          <div className="flex items-center gap-2.5 text-right">
            <div>
              <div className="text-[13.5px] font-semibold text-[#70b0ff]">{colTeam.name}</div>
              <div className="text-[11px] text-[#9ca3af]">Skor kanan</div>
            </div>
            <TeamLogo teamId={colTeam.id} size={26} />
          </div>
        </div>

        {/* Leg 1 (& optional Leg 2) Editors */}
        <div className="space-y-4 p-5">
          <div>
            <div className="mb-2 flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[#e5e7eb]">
                {isSingleMeeting
                  ? `Pertandingan Tunggal (Single RR ${isBo2 ? 'Bo2' : 'Bo3'})`
                  : 'Leg 1 (Putaran 1)'}
              </span>
              <span className="text-[#9ca3af]">Week {pair.leg1Week}</span>
            </div>
            <div className={`grid gap-1.5 ${isBo2 ? 'grid-cols-4' : 'grid-cols-5'}`}>
              {options.map((opt) => {
                const active = leg1Preset === opt.value;
                const activeStyle =
                  opt.tone === 'win'
                    ? 'border-[#22c55e] bg-[#195b17] text-white'
                    : opt.tone === 'tie'
                      ? 'border-[#eab308] bg-[#4f4214] text-white'
                      : opt.tone === 'loss'
                        ? 'border-[#ef4444] bg-[#651717] text-white'
                        : 'border-[#70b0ff] bg-[#2a3140] text-white';

                return (
                  <button
                    key={`leg1-${opt.value}`}
                    type="button"
                    data-testid={`leg1-${opt.value}`}
                    onClick={() => setLeg1Preset(opt.value)}
                    className={`rounded-[3px] border px-2 py-2 text-[12px] font-semibold tabular-nums transition-colors ${
                      active
                        ? activeStyle
                        : 'border-[#3a3d42] bg-[#23262c] text-[#d1d5db] hover:bg-[#2d3139]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!isSingleMeeting && (
            <div>
              <div className="mb-2 flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#e5e7eb]">Leg 2 (Putaran 2)</span>
                <span className="text-[#9ca3af]">Week {pair.leg2Week}</span>
              </div>
              <div className={`grid gap-1.5 ${isBo2 ? 'grid-cols-4' : 'grid-cols-5'}`}>
                {options.map((opt) => {
                  const active = leg2Preset === opt.value;
                  const activeStyle =
                    opt.tone === 'win'
                      ? 'border-[#22c55e] bg-[#195b17] text-white'
                      : opt.tone === 'tie'
                        ? 'border-[#eab308] bg-[#4f4214] text-white'
                        : opt.tone === 'loss'
                          ? 'border-[#ef4444] bg-[#651717] text-white'
                          : 'border-[#70b0ff] bg-[#2a3140] text-white';

                  return (
                    <button
                      key={`leg2-${opt.value}`}
                      type="button"
                      data-testid={`leg2-${opt.value}`}
                      onClick={() => setLeg2Preset(opt.value)}
                      className={`rounded-[3px] border px-2 py-2 text-[12px] font-semibold tabular-nums transition-colors ${
                        active
                          ? activeStyle
                          : 'border-[#3a3d42] bg-[#23262c] text-[#d1d5db] hover:bg-[#2d3139]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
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
            data-testid="save-match-btn"
            className="rounded-[3px] bg-[#1d781d] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#238d23]"
          >
            Simpan Hasil
          </button>
        </div>
      </div>
    </div>
  );
}
