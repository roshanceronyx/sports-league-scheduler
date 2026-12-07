
import type {
  Fixture,
  LeagueData,
  ScheduleValidationResult,
  ValidationCategory,
  ValidationIssue
} from '../models/league.models';

function timeToMinutes(time: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  if (!match) {
    return -1;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function intervalsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

function pairKey(teamAId: string, teamBId: string): string {
  return [teamAId, teamBId].sort().join('|');
}

function createIssue(
  category: ValidationCategory,
  message: string,
  fixtureIds: string[] = [],
  teamIds: string[] = [],
  suggestion?: string,
  date?: string,
  venueId?: string
): ValidationIssue {
  return {
    id: `${category}-${fixtureIds.join('-')}-${teamIds.join('-')}`,
    category,
    severity: 'ERROR',
    message,
    fixtureIds,
    teamIds,
    suggestion,
    date,
    venueId
  };
}

/**
 * Independently validates a generated league schedule.
 *
 * This function does not modify the supplied fixtures.
 */
export function validateSchedule(
  league: LeagueData,
  fixtures: readonly Fixture[]
): ScheduleValidationResult {

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const teams = league.teams.filter(team => team.active);

  const venues = league.venues.filter(venue => venue.active);

  const dates = league.availableDates.filter(date => date.active);

  const slots = league.timeSlots.filter(slot => slot.active);

  const teamMap = new Map(
    teams.map(team => [team.id, team])
  );

  const venueMap = new Map(
    venues.map(venue => [venue.id, venue])
  );

  const dateMap = new Map(
    dates.map(date => [date.id, date])
  );

  const slotMap = new Map(
    slots.map(slot => [slot.id, slot])
  );

  const expectedFixtureCount =
    (teams.length * (teams.length - 1)) / 2;

  const seenPairs = new Map<string, Fixture>();

  const teamDailyMatches = new Map<string, Fixture[]>();

  const venueMatches = new Map<string, Fixture[]>();

  const teamTimeMatches = new Map<string, Fixture[]>();

  let totalChecks = 0;

  const addError = (issue: ValidationIssue): void => {
    errors.push(issue);
  };

  // ----------------------------------------------------------
  // CHECK 1: Fixture count
  // ----------------------------------------------------------

  totalChecks++;

  if (fixtures.length !== expectedFixtureCount) {
    addError(
      createIssue(
        'FIXTURE_COUNT',
        `Expected ${expectedFixtureCount} fixtures, but received ${fixtures.length}.`,
        [],
        [],
        'Regenerate the complete single round-robin fixture list.'
      )
    );
  }

  // ----------------------------------------------------------
  // CHECK 2: Individual fixture validation
  // ----------------------------------------------------------

  for (const fixture of fixtures) {

    totalChecks++;

    if (
      !fixture.homeTeamId ||
      !fixture.awayTeamId ||
      fixture.homeTeamId === fixture.awayTeamId
    ) {
      addError(
        createIssue(
          'SELF_MATCH',
          `Fixture ${fixture.id} contains invalid or identical teams.`,
          [fixture.id],
          [fixture.homeTeamId, fixture.awayTeamId]
        )
      );

      continue;
    }

    const homeTeam = teamMap.get(fixture.homeTeamId);

    const awayTeam = teamMap.get(fixture.awayTeamId);

    if (!homeTeam || !awayTeam) {
      addError(
        createIssue(
          'INVALID_ASSIGNMENT',
          `Fixture ${fixture.id} references an inactive or unknown team.`,
          [fixture.id],
          [fixture.homeTeamId, fixture.awayTeamId]
        )
      );

      continue;
    }

    // Duplicate fixture detection.

    totalChecks++;

    const key = pairKey(
      fixture.homeTeamId,
      fixture.awayTeamId
    );

    const previous = seenPairs.get(key);

    if (previous) {
      addError(
        createIssue(
          'DUPLICATE_FIXTURE',
          `Teams ${homeTeam.name} and ${awayTeam.name} are scheduled more than once.`,
          [previous.id, fixture.id],
          [homeTeam.id, awayTeam.id]
        )
      );
    } else {
      seenPairs.set(key, fixture);
    }

    // --------------------------------------------------------
    // Check complete resource assignment.
    // --------------------------------------------------------

    totalChecks++;

    if (!fixture.assignment) {

      if (league.configuration.constraints.requireCompleteAssignment) {
        addError(
          createIssue(
            'INVALID_ASSIGNMENT',
            `Fixture ${fixture.id} has no date, venue or time-slot assignment.`,
            [fixture.id],
            [homeTeam.id, awayTeam.id]
          )
        );
      }

      continue;
    }

    const assignment = fixture.assignment;

    const date = dateMap.get(assignment.dateId);

    const venue = venueMap.get(assignment.venueId);

    const slot = slotMap.get(assignment.slotId);

    // Date validation.

    totalChecks++;

    const parsedDate = new Date(`${assignment.date}T00:00:00.000Z`);

    const validIsoDate =
      /^\d{4}-\d{2}-\d{2}$/.test(assignment.date) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === assignment.date;

    if (
      !date ||
      date.date !== assignment.date ||
      !validIsoDate
    ) {
      addError(
        createIssue(
          'INVALID_DATE',
          `Fixture ${fixture.id} uses an invalid or unconfigured date.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Choose an active configured league date.',
          assignment.date
        )
      );

      continue;
    }

    // Venue validation.

    totalChecks++;

    if (!venue) {
      addError(
        createIssue(
          'INVALID_VENUE',
          `Fixture ${fixture.id} references an invalid or inactive venue.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Choose an active configured venue.',
          assignment.date,
          assignment.venueId
        )
      );

      continue;
    }

    // Time slot validation.

    totalChecks++;

    if (!slot) {
      addError(
        createIssue(
          'INVALID_TIME_SLOT',
          `Fixture ${fixture.id} references an invalid or inactive time slot.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Choose an active configured time slot.',
          assignment.date,
          venue.id
        )
      );

      continue;
    }

    const slotStart = timeToMinutes(slot.startTime);

    const slotEnd = timeToMinutes(slot.endTime);

    const assignmentStart = timeToMinutes(assignment.startTime);

    const assignmentEnd = timeToMinutes(assignment.endTime);

    if (
      slotStart < 0 ||
      slotEnd <= slotStart ||
      assignmentStart !== slotStart ||
      assignmentEnd !== slotEnd
    ) {
      addError(
        createIssue(
          'INVALID_TIME_SLOT',
          `Fixture ${fixture.id} has an invalid or mismatched time interval.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Use the exact start and end times of a configured slot.',
          assignment.date,
          venue.id
        )
      );

      continue;
    }

    // Team availability.

    totalChecks++;

    if (
      homeTeam.unavailableDateIds.includes(date.id) ||
      awayTeam.unavailableDateIds.includes(date.id) ||
      homeTeam.unavailableSlotIds.includes(slot.id) ||
      awayTeam.unavailableSlotIds.includes(slot.id)
    ) {
      addError(
        createIssue(
          'TEAM_UNAVAILABLE',
          `One or both teams are unavailable for fixture ${fixture.id}.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Choose a date and slot available to both teams.',
          date.date,
          venue.id
        )
      );
    }

    // Venue availability.

    totalChecks++;

    if (
      venue.unavailableDateIds.includes(date.id) ||
      venue.unavailableSlotIds.includes(slot.id)
    ) {
      addError(
        createIssue(
          'VENUE_UNAVAILABLE',
          `Venue ${venue.name} is unavailable for fixture ${fixture.id}.`,
          [fixture.id],
          [homeTeam.id, awayTeam.id],
          'Choose another available venue or time slot.',
          date.date,
          venue.id
        )
      );
    }

    // Store daily team assignments.

    for (const teamId of [homeTeam.id, awayTeam.id]) {

      const dailyKey = `${teamId}|${date.date}`;

      const dailyMatches = teamDailyMatches.get(dailyKey) ?? [];

      dailyMatches.push(fixture);

      teamDailyMatches.set(dailyKey, dailyMatches);

      const teamKey = `${teamId}|${date.date}`;

      const timeMatches = teamTimeMatches.get(teamKey) ?? [];

      timeMatches.push(fixture);

      teamTimeMatches.set(teamKey, timeMatches);
    }

    // Store venue assignments.

    const venueKey = `${venue.id}|${date.date}`;

    const matchesAtVenue = venueMatches.get(venueKey) ?? [];

    matchesAtVenue.push(fixture);

    venueMatches.set(venueKey, matchesAtVenue);
  }

  // ----------------------------------------------------------
  // CHECK 3: Every expected team pair appears exactly once.
  // ----------------------------------------------------------

  for (let i = 0; i < teams.length; i++) {

    for (let j = i + 1; j < teams.length; j++) {

      totalChecks++;

      const key = pairKey(teams[i].id, teams[j].id);

      if (!seenPairs.has(key)) {

        addError(
          createIssue(
            'FIXTURE_COUNT',
            `Missing fixture between ${teams[i].name} and ${teams[j].name}.`,
            [],
            [teams[i].id, teams[j].id]
          )
        );
      }
    }
  }

  // ----------------------------------------------------------
  // CHECK 4: Maximum matches per team per day.
  // ----------------------------------------------------------

  for (const [key, matches] of teamDailyMatches) {

    totalChecks++;

    const [teamId, date] = key.split('|');

    const maximum =
      league.configuration.constraints.maxMatchesPerTeamPerDay;

    if (matches.length > maximum) {

      addError(
        createIssue(
          'TEAM_DAILY_CONFLICT',
          `Team ${teamId} has ${matches.length} matches on ${date}. Maximum allowed: ${maximum}.`,
          matches.map(match => match.id),
          [teamId],
          'Move one or more matches to another available date.',
          date
        )
      );
    }
  }

  // ----------------------------------------------------------
  // CHECK 5: Overlapping team matches.
  // ----------------------------------------------------------

  for (const [key, matches] of teamTimeMatches) {

    const [teamId, date] = key.split('|');

    for (let i = 0; i < matches.length; i++) {

      for (let j = i + 1; j < matches.length; j++) {

        totalChecks++;

        const first = matches[i].assignment!;

        const second = matches[j].assignment!;

        if (
          !league.configuration.constraints.allowTeamOverlappingMatches &&
          intervalsOverlap(
            timeToMinutes(first.startTime),
            timeToMinutes(first.endTime),
            timeToMinutes(second.startTime),
            timeToMinutes(second.endTime)
          )
        ) {

          addError(
            createIssue(
              'TEAM_OVERLAP',
              `Team ${teamId} has overlapping matches on ${date}.`,
              [matches[i].id, matches[j].id],
              [teamId],
              'Move one fixture to another date or non-overlapping slot.',
              date
            )
          );
        }
      }
    }
  }

  // ----------------------------------------------------------
  // CHECK 6: Venue double-booking.
  // ----------------------------------------------------------

  for (const [key, matches] of venueMatches) {

    const [venueId, date] = key.split('|');

    for (let i = 0; i < matches.length; i++) {

      for (let j = i + 1; j < matches.length; j++) {

        totalChecks++;

        const first = matches[i].assignment!;

        const second = matches[j].assignment!;

        if (
          !league.configuration.constraints.allowVenueDoubleBooking &&
          intervalsOverlap(
            timeToMinutes(first.startTime),
            timeToMinutes(first.endTime),
            timeToMinutes(second.startTime),
            timeToMinutes(second.endTime)
          )
        ) {

          addError(
            createIssue(
              'VENUE_DOUBLE_BOOKING',
              `Venue ${venueId} has overlapping matches on ${date}.`,
              [matches[i].id, matches[j].id],
              [],
              'Assign another venue or time slot.',
              date,
              venueId
            )
          );
        }
      }
    }
  }

  const passedChecks = totalChecks - errors.length;

  return {
    valid: errors.length === 0,

    totalChecks,

    passedChecks: Math.max(0, passedChecks),

    failedChecks: errors.length,

    errors,

    warnings,

    validatedAt: new Date().toISOString()
  };
}
