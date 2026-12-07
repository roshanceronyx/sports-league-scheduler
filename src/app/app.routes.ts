import { Routes } from '@angular/router';

import { DashboardComponent } from './features/dashboard/dashboard/dashboard';
import { TeamManagement } from './features/configuration/teams/team-management/team-management';
import { VenueManagement } from './features/configuration/venues/venue-management/venue-management';
import { AvailabilityManagement } from './features/configuration/availability/availability-management/availability-management';
import { FixturesPage } from './features/fixtures/fixtures-page/fixtures-page';
import { FixturesCalendar } from './features/fixtures/components/fixtures-calendar/fixtures-calendar';
import { FairnessReport } from './features/fairness-report/fairness-report/fairness-report';
import { NotFoundPage } from './features/not-found/not-found';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    title: 'Dashboard | LeagueFlow',
  },
  {
    path: 'teams',
    component: TeamManagement,
    title: 'Teams | LeagueFlow',
  },
  {
    path: 'venues',
    component: VenueManagement,
    title: 'Venues | LeagueFlow',
  },
  {
    path: 'availability',
    component: AvailabilityManagement,
    title: 'Availability | LeagueFlow',
  },
  {
    path: 'fixtures',
    component: FixturesPage,
    title: 'Fixtures | LeagueFlow',
  },
  {
    path: 'calendar',
    component: FixturesCalendar,
    title: 'Calendar | LeagueFlow',
  },
  {
    path: 'fairness',
    component: FairnessReport,
    title: 'Fairness Report | LeagueFlow',
  },
  {
    path: '**',
    component: NotFoundPage,
    title: 'Page Not Found | LeagueFlow',
  },
];