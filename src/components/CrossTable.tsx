import type { PairMatchup, Team, TeamId } from '../types/mpl';
import { getCrossTableCell } from '../utils/standings';
import { TeamLogo } from './TeamLogo';

interface CrossTableProps {
  teams: Team[];
  matchups: Record<string, PairMatchup>;
  selectedTeamId: TeamId | null;
  readOnly?: boolean;
  onEditMatchup: (rowTeamId: TeamId, colTeamId: TeamId) => void;
}

export function CrossTable({
  teams,
  matchups,
  selectedTeamId,
  readOnly = false,
  onEditMatchup,
}: CrossTableProps) {
  return (
    <div className="w-full overflow-x-auto" data-testid="cross-table">
      <table className="w-full border-collapse bg-[#1b1d21]">
        <tbody>
          {teams.map((rowTeam) => {
            const isRowSelected = selectedTeamId === rowTeam.id;
            return (
              <tr key={rowTeam.id}>
                {/* Left Team Logo Cell */}
                <th
                  scope="row"
                  className={`h-[41px] w-[48px] min-w-[48px] border border-[#3a3d42] text-center align-middle transition-colors ${
                    isRowSelected ? 'bg-[#2c3340]' : 'bg-[#22252a]'
                  }`}
                  title={rowTeam.name}
                >
                  <div className="flex items-center justify-center">
                    <TeamLogo teamId={rowTeam.id} size={22} />
                  </div>
                </th>

                {/* Matchup Cells */}
                {teams.map((colTeam) => {
                  const cell = getCrossTableCell(rowTeam.id, colTeam.id, matchups);
                  const isHighlighted =
                    selectedTeamId !== null &&
                    (selectedTeamId === rowTeam.id || selectedTeamId === colTeam.id);

                  if (cell.isDiagonal) {
                    return (
                      <td
                        key={colTeam.id}
                        className="h-[41px] min-w-[56px] border border-[#3a3d42] bg-[#45484f]"
                        aria-label={`${rowTeam.name} diagonal`}
                      />
                    );
                  }

                  let bgClass = readOnly ? 'bg-[#202328]' : 'bg-[#202328] hover:bg-[#2b3038]';
                  if (cell.status === 'win') {
                    bgClass = readOnly ? 'bg-[#195b17]' : 'bg-[#195b17] hover:bg-[#21721e]';
                  } else if (cell.status === 'tie') {
                    bgClass = readOnly ? 'bg-[#4f4214]' : 'bg-[#4f4214] hover:bg-[#625219]';
                  } else if (cell.status === 'loss') {
                    bgClass = readOnly ? 'bg-[#651717]' : 'bg-[#651717] hover:bg-[#7d1d1d]';
                  }

                  const cellInner =
                    cell.legsPlayed > 0 ? (
                      cell.meetings === 1 ? (
                        <span className="text-[13px] font-bold leading-tight text-white tabular-nums">
                          {cell.totalRowGames}-{cell.totalColGames}
                        </span>
                      ) : (
                        <>
                          <span className="text-[13px] font-bold leading-tight text-white tabular-nums">
                            {cell.totalRowGames}-{cell.totalColGames}
                          </span>
                          <span className="mt-0.5 whitespace-nowrap text-[10px] leading-none text-[#d7dbe0] tabular-nums">
                            {cell.leg1Text}, {cell.leg2Text}
                          </span>
                        </>
                      )
                    ) : (
                      <span className="text-[12px] text-[#7c838d]">-</span>
                    );

                  return (
                    <td
                      key={colTeam.id}
                      className={`h-[41px] min-w-[56px] border border-[#3a3d42] p-0 ${bgClass} ${
                        isHighlighted ? 'ring-1 ring-inset ring-[#70b0ff]/70' : ''
                      } transition-colors duration-100`}
                    >
                      {readOnly ? (
                        <div className="flex h-full w-full flex-col items-center justify-center px-1 py-0.5 text-center">
                          {cellInner}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEditMatchup(rowTeam.id, colTeam.id)}
                          data-testid={`cell-${rowTeam.id}-${colTeam.id}`}
                          aria-label={`Edit ${rowTeam.name} vs ${colTeam.name}`}
                          className="flex h-full w-full flex-col items-center justify-center px-1 py-0.5 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
                        >
                          {cellInner}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}

          {/* Bottom Column Logos Row (matching Liquipedia Cross Table layout) */}
          <tr>
            <td className="h-[38px] w-[48px] border border-[#3a3d42] bg-[#22252a]" />
            {teams.map((colTeam) => {
              const isColSelected = selectedTeamId === colTeam.id;
              return (
                <th
                  key={colTeam.id}
                  scope="col"
                  className={`h-[38px] min-w-[56px] border border-[#3a3d42] text-center align-middle transition-colors ${
                    isColSelected ? 'bg-[#2c3340]' : 'bg-[#22252a]'
                  }`}
                  title={colTeam.name}
                >
                  <div className="flex items-center justify-center">
                    <TeamLogo teamId={colTeam.id} size={22} />
                  </div>
                </th>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
