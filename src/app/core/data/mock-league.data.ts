
import { LeagueData } from '../models/league.models';

/**
 * Sports League Match Scheduler
 * Mock league configuration and sample data.
 *
 * All teams and league names are fictional.
 */

export const MOCK_LEAGUE_DATA: LeagueData = {
  // ==========================================================
  // LEAGUE CONFIGURATION
  // ==========================================================

  configuration: {
    id: 'league-pune-2026',

    name: 'Pune Premier Sports League',

    season: '2026-2027',

    format: 'SINGLE_ROUND_ROBIN',

    timezone: 'Asia/Kolkata',

    constraints: {
      maxMatchesPerTeamPerDay: 1,

      allowSelfMatches: false,

      allowDuplicateFixtures: false,

      allowVenueDoubleBooking: false,

      allowTeamOverlappingMatches: false,

      supportBye: true,

      requireCompleteAssignment: true
    },

    /**
     * Optimization weights are percentages.
     * Total = 100.
     *
     * Hard constraints are never represented as weights.
     * They must always pass validation.
     */

    optimizationWeights: {
      homeAwayBalance: 35,

      travelDistance: 30,

      restDayFairness: 25,

      resourceUtilization: 10
    },

    optimization: {
      maxIterations: 2000,

      maxBacktrackingNodes: 100000,

      maxRestarts: 5
    }
  },

  // ==========================================================
  // TEAMS
  // ==========================================================

  teams: [
    {
      id: 'team-001',
      name: 'Wakad Warriors',
      shortName: 'WAK',
      city: 'Wakad, Pune',

      location: {
        latitude: 18.5978,
        longitude: 73.7636
      },

      homeVenueId: 'venue-001',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'team-002',
      name: 'Hinjewadi Hawks',
      shortName: 'HIN',
      city: 'Hinjewadi, Pune',

      location: {
        latitude: 18.5912,
        longitude: 73.7389
      },

      homeVenueId: 'venue-002',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'team-003',
      name: 'Baner Blazers',
      shortName: 'BAN',
      city: 'Baner, Pune',

      location: {
        latitude: 18.5590,
        longitude: 73.7868
      },

      homeVenueId: 'venue-003',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'team-004',
      name: 'Aundh Avengers',
      shortName: 'AUN',
      city: 'Aundh, Pune',

      location: {
        latitude: 18.5619,
        longitude: 73.8077
      },

      homeVenueId: 'venue-004',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'team-005',
      name: 'Pimple Panthers',
      shortName: 'PIM',
      city: 'Pimple Saudagar, Pune',

      location: {
        latitude: 18.5985,
        longitude: 73.7975
      },

      homeVenueId: 'venue-001',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'team-006',
      name: 'Tathawade Titans',
      shortName: 'TAT',
      city: 'Tathawade, Pune',

      location: {
        latitude: 18.6186,
        longitude: 73.7497
      },

      homeVenueId: 'venue-002',

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    }
  ],

  // ==========================================================
  // VENUES
  // ==========================================================

  venues: [
    {
      id: 'venue-001',

      name: 'Wakad Sports Arena',

      shortName: 'Wakad Arena',

      address: 'Wakad, Pune, Maharashtra',

      city: 'Pune',

      location: {
        latitude: 18.5978,
        longitude: 73.7636
      },

      capacity: 5000,

      surface: 'GRASS',

      facilities: [
        'Parking',
        'Changing Rooms',
        'Floodlights',
        'First Aid',
        'Spectator Seating'
      ],

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'venue-002',

      name: 'Hinjewadi Sports Complex',

      shortName: 'Hinjewadi Complex',

      address: 'Hinjewadi Phase 1, Pune, Maharashtra',

      city: 'Pune',

      location: {
        latitude: 18.5912,
        longitude: 73.7389
      },

      capacity: 8000,

      surface: 'ARTIFICIAL',

      facilities: [
        'Parking',
        'Changing Rooms',
        'Floodlights',
        'First Aid',
        'Medical Room'
      ],

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'venue-003',

      name: 'Baner Athletic Ground',

      shortName: 'Baner Ground',

      address: 'Baner, Pune, Maharashtra',

      city: 'Pune',

      location: {
        latitude: 18.5590,
        longitude: 73.7868
      },

      capacity: 4000,

      surface: 'GRASS',

      facilities: [
        'Parking',
        'Changing Rooms',
        'First Aid',
        'Spectator Seating'
      ],

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    },

    {
      id: 'venue-004',

      name: 'Aundh Sports Stadium',

      shortName: 'Aundh Stadium',

      address: 'Aundh, Pune, Maharashtra',

      city: 'Pune',

      location: {
        latitude: 18.5619,
        longitude: 73.8077
      },

      capacity: 6000,

      surface: 'GRASS',

      facilities: [
        'Parking',
        'Changing Rooms',
        'Floodlights',
        'First Aid',
        'Spectator Seating'
      ],

      unavailableDateIds: [],
      unavailableSlotIds: [],

      active: true
    }
  ],

  // ==========================================================
  // AVAILABLE MATCH DATES
  // ==========================================================

  availableDates: [
    {
      id: 'date-001',
      date: '2026-12-14',
      label: 'December 14, 2026',
      active: true
    },
    {
      id: 'date-002',
      date: '2026-12-15',
      label: 'December 15, 2026',
      active: true
    },
    {
      id: 'date-003',
      date: '2026-12-16',
      label: 'December 16, 2026',
      active: true
    },
    {
      id: 'date-004',
      date: '2026-12-17',
      label: 'December 17, 2026',
      active: true
    },
    {
      id: 'date-005',
      date: '2026-12-18',
      label: 'December 18, 2026',
      active: true
    },
    {
      id: 'date-006',
      date: '2026-12-19',
      label: 'December 19, 2026',
      active: true
    },
    {
      id: 'date-007',
      date: '2026-12-20',
      label: 'December 20, 2026',
      active: true
    },
    {
      id: 'date-008',
      date: '2026-12-21',
      label: 'December 21, 2026',
      active: true
    },
    {
      id: 'date-009',
      date: '2026-12-22',
      label: 'December 22, 2026',
      active: true
    },
    {
      id: 'date-010',
      date: '2026-12-23',
      label: 'December 23, 2026',
      active: true
    }
  ],

  // ==========================================================
  // AVAILABLE TIME SLOTS
  // ==========================================================

  timeSlots: [
    {
      id: 'slot-001',

      name: 'Morning',

      startTime: '09:00',

      endTime: '11:00',

      active: true
    },

    {
      id: 'slot-002',

      name: 'Afternoon',

      startTime: '14:00',

      endTime: '16:00',

      active: true
    },

    {
      id: 'slot-003',

      name: 'Evening',

      startTime: '18:00',

      endTime: '20:00',

      active: true
    }
  ],

  // ==========================================================
  // FIXTURES
  // ==========================================================

  /**
   * Initially empty.
   *
   * The scheduling engine will generate fixtures
   * using the configured teams and Circle Method.
   */

  fixtures: []
};
