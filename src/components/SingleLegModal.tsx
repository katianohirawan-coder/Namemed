import { X } from 'lucide-react';
import { useState } from 'react';
import { ALL_TEAMS_MAP } from '../data/regionalData';
import type { LegScore, PairMatchup, RegionalSeriesMode, ScheduledMatchLeg, Team } from '../types/mpl';
import { TeamLogo } from './TeamLogo';

interface SingleLegModalProps {
  match: ScheduledMatchLeg;
  pair: PairMatchup;
  teams?: Team[];
  seriesMode?: RegionalSeriesMode;
  onSave: (score: LegScore | null) => void;
  onClose: () => void;
}

type PresetOption = '2-0' | '2-1' | '1-1' | '1-2' | '0-2' | 'unplayed';

export function SingleLegModal({
  match,
  pair,
  teams,
  seriesMode = 'bo3',
  onSave,
  onClose,
}: SingleLegModalProps) {
  const leftTeam = teams?.find((t) => t.id === match.leftTeamId) ?? ALL_TEAMS_MAP[match.leftTeamId];
  const rightTeam =
    teams?.find((t) => t.id === match.rightTeamId) ?? ALL_TEAMS_MAP[match.rightTeamId];
  if (!leftTeam || !rightTeam) return null;

  const isSingleMeeting = pair.meetings === 1 || pair.leg2Week === 0;
  const isBo2 = seriesMode === 'bo2';
  const leftIsTeam1 = pair.team1Id === match.leftTeamId;

  const currentLeg = pair[match.leg];
  const initialPreset: PresetOption = (() => {
    if (!currentLeg) return 'unplayed';
    const l = leftIsTeam1 ? currentLeg.team1Games : currentLeg.team2Games;
    const r = leftIsTeam1 ? currentLeg.team2Games : currentLeg.team1Games;
    if (l === 2 && r === 0) return '2-0';
    if (l === 2 && r === 1) return '2-1';
    if (l === 1 && r === 1) return '1-1';
    if (l === 1 && r === 2) return '1-2';
    if (l === 0 && r === 2) return '0-2';
    return 'unplayed';
  })();

  const [preset, setPreset] = useState<PresetOption>(initialPreset);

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
    if (preset === 'unplayed') {
      onSave(null);
      onClose();
      return;
    }
    const [l, r] = preset.split('-').map(Number);
    onSave(
      leftIsTeam1 ? { team1Games: l, team2Games: r } : { team1Games: r, team2Games: l }
    );
    onClose();
  };

  const formatShort = isBo2 ? 'Bo2 · Seri' : 'Bo3';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="single-leg-modal-title"
    >
      <div className="w-full max-w-md rounded-[6px] border border-[#3f434a] bg-[#1c1e23] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#34373d] bg-[#25282e] px-4 py-3">
          <h3 id="single-leg-modal-title" className="text-[14px] font-bold text-white">
            Week {match.week} · Day {match.day} (
            {isSingleMeeting ? formatShort : `${match.leg === 'leg1' ? 'Leg 1' : 'Leg 2'} ${formatShort}`})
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

        <div className="flex items-center justify-between border-b border-[#2e3137] bg-[#17191d] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <TeamLogo teamId={leftTeam.id} size={26} />
            <div>
              <div className="text-[13.5px] font-semibold text-[#70b0ff]">{leftTeam.name}</div>
              <div className="text-[11px] text-[#9ca3af]">Skor kiri</div>
            </div>
          </div>
          <span className="text-[12px] font-bold text-[#6b7280]">VS</span>
          <div className="flex items-center gap-2.5 text-right">
            <div>
              <div className="text-[13.5px] font-semibold text-[#70b0ff]">{rightTeam.name}</div>
              <div className="text-[11px] text-[#9ca3af]">Skor kanan</div>
            </div>
            <TeamLogo teamId={rightTeam.id} size={26} />
          </div>
        </div>

        <div className="p-5">
          <div className={`grid gap-1.5 ${isBo2 ? 'grid-cols-4' : 'grid-cols-5'}`}>
            {options.map((opt) => {
              const active = preset === opt.value;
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
                  key={opt.value}
                  type="button"
                  data-testid={`single-leg-${opt.value}`}
                  onClick={() => setPreset(opt.value)}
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
            data-testid="save-single-leg-btn"
            className="rounded-[3px] bg-[#1d781d] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#238d23]"
          >
            Simpan Hasil
          </button>
        </div>
      </div>
    </div>
  );
}
