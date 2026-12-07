
import type {
  RoundRobinGenerationResult,
  RoundRobinPair,
  Team
} from '../models/league.models';

/**
 * Generates all single round-robin fixtures using
 * the Circle Method.
 *
 * Each unordered pair appears exactly once.
 *
 * Supports:
 * - Even team counts
 * - Odd team counts using BYE
 * - Deterministic fixture generation
 */
export function generateRoundRobinFixtures(
  teams: readonly Team[]
): RoundRobinGenerationResult {

  const teamIds = teams
    .filter(team => team.active)
    .map(team => team.id);

  if (teamIds.length < 2) {
    throw new Error(
      'At least two active teams are required.'
    );
  }

  if (new Set(teamIds).size !== teamIds.length) {
    throw new Error('Duplicate team IDs are not allowed.');
  }

  const totalTeams = teamIds.length;

  const participants: (string | null)[] = [...teamIds];

  // Odd number of teams requires a virtual BYE.
  if (participants.length % 2 !== 0) {
    participants.push(null);
  }

  const participantCount = participants.length;

  const totalRounds = participantCount - 1;

  const matchesPerRound = participantCount / 2;

  const rounds: RoundRobinPair[][] = [];

  const fixtures: RoundRobinPair[] = [];

  const byeTeamIds: string[] = [];

  const homeAwayCounts = new Map(
    teamIds.map(id => [id, { home: 0, away: 0 }])
  );

  let rotatingTeams = [...participants];

  for (
    let roundIndex = 0;
    roundIndex < totalRounds;
    roundIndex++
  ) {

    const roundNumber = roundIndex + 1;

    const roundFixtures: RoundRobinPair[] = [];

    for (
      let matchIndex = 0;
      matchIndex < matchesPerRound;
      matchIndex++
    ) {

      const first = rotatingTeams[matchIndex];

      const second =
        rotatingTeams[
          participantCount - 1 - matchIndex
        ];

      // Handle BYE.
      if (first === null || second === null) {

        const byeTeam = first ?? second;

        if (byeTeam !== null) {
          byeTeamIds.push(byeTeam);
        }

        continue;
      }

      // Preserve the Circle Method pairings while greedily balancing
      // home/away counts across the league.
      const firstCounts = homeAwayCounts.get(first)!;
      const secondCounts = homeAwayCounts.get(second)!;

      const firstHomeCost =
        Math.abs(firstCounts.home + 1 - firstCounts.away) +
        Math.abs(secondCounts.home - (secondCounts.away + 1));

      const secondHomeCost =
        Math.abs(secondCounts.home + 1 - secondCounts.away) +
        Math.abs(firstCounts.home - (firstCounts.away + 1));

      const firstIsHome =
        firstHomeCost < secondHomeCost ||
        (firstHomeCost === secondHomeCost &&
          (roundIndex + matchIndex) % 2 === 0);

      const homeTeamId = firstIsHome ? first : second;
      const awayTeamId = firstIsHome ? second : first;

      homeAwayCounts.get(homeTeamId)!.home++;
      homeAwayCounts.get(awayTeamId)!.away++;

      const fixture: RoundRobinPair = {
        roundNumber,
        teamAId: homeTeamId,
        teamBId: awayTeamId
      };

      roundFixtures.push(fixture);

      fixtures.push(fixture);
    }

    rounds.push(roundFixtures);

    // Circle rotation:
    // Keep the first participant fixed.
    // Rotate all remaining participants clockwise.

    const fixed = rotatingTeams[0];

    const rotating = rotatingTeams.slice(1);

    const last = rotating.pop()!;

    rotating.unshift(last);

    rotatingTeams = [fixed, ...rotating];
  }

  const expectedFixtures =
    (totalTeams * (totalTeams - 1)) / 2;

  if (fixtures.length !== expectedFixtures) {
    throw new Error(
      `Round-robin generation failed. Expected ${expectedFixtures} fixtures, generated ${fixtures.length}.`
    );
  }

  // Verify no unordered pair occurs twice.
  const pairKeys = new Set<string>();

  for (const fixture of fixtures) {

    const pairKey = [
      fixture.teamAId,
      fixture.teamBId
    ].sort().join('|');

    if (pairKeys.has(pairKey)) {
      throw new Error(
        `Duplicate fixture detected: ${pairKey}`
      );
    }

    pairKeys.add(pairKey);
  }

  return {
    rounds,
    fixtures,
    totalTeams,
    totalFixtures: fixtures.length,
    totalRounds,
    byeTeamIds
  };
}
