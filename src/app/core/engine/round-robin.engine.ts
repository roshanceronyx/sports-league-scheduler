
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

      const fixture: RoundRobinPair = {
        roundNumber,
        teamAId: first,
        teamBId: second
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
