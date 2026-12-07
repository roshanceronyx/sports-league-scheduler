import {
  Component,
  inject
} from '@angular/core';
import { LeagueStateService } from '../../../core/services/league-state';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <h2>Sports League Dashboard</h2>

    <p>
      Active Teams:
      {{ leagueState.activeTeamsCount() }}
    </p>

    <p>
      Total Fixtures:
      {{ leagueState.totalFixtures() }}
    </p>

    <p>
      Scheduled Fixtures:
      {{ leagueState.scheduledFixtures() }}
    </p>

    <p>
      Schedule Status:
      {{ leagueState.scheduleStatus() }}
    </p>

    <button (click)="generateSchedule()">
      Generate Schedule
    </button>
  `
})
export class DashboardComponent {

  readonly leagueState = inject(LeagueStateService);

  generateSchedule(): void {

    const result = this.leagueState.generateSchedule();

    console.log('Scheduling Result:', result);

    console.log(
      'Generated Fixtures:',
      this.leagueState.fixtures()
    );

    console.log(
      'Validation:',
      this.leagueState.validation()
    );

    console.log(
      'Fairness:',
      this.leagueState.fairnessMetrics()
    );
  }
}