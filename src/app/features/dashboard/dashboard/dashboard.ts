import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog/confirm-dialog';
import type { Fixture, ScheduleStatus } from '../../../core/models/league.models';
import { LeagueStateService } from '../../../core/services/league-state';
import { ConstraintStatus } from '../components/constraint-status/constraint-status';
import { StatCard } from '../components/stat-card/stat-card';

interface RecentFixture {
  id: string;
  round: number;
  homeTeam: string;
  awayTeam: string;
  date: string;
  venue: string;
  status: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatDialogModule, StatCard, ConstraintStatus],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent {
  readonly leagueState = inject(LeagueStateService);
  private readonly dialog = inject(MatDialog);
  readonly isGenerating = signal(false);
  readonly actionMessage = signal('');
  readonly actionTone = signal<'success' | 'warning' | 'error' | 'info'>('info');

  readonly recentFixtures = computed<RecentFixture[]>(() => {
    const fixtures = [...this.leagueState.fixtures()]
      .sort((a, b) => {
        const dateA = a.assignment?.date ?? '';
        const dateB = b.assignment?.date ?? '';
        return dateB.localeCompare(dateA) || b.roundNumber - a.roundNumber;
      })
      .slice(0, 5);

    const teams = this.leagueState.teams();
    const venues = this.leagueState.venues();

    return fixtures.map((fixture: Fixture) => {
      const assignment = fixture.assignment;
      const home = teams.find(team => team.id === fixture.homeTeamId);
      const away = teams.find(team => team.id === fixture.awayTeamId);
      const venue = assignment
        ? venues.find(item => item.id === assignment.venueId)
        : undefined;

      return {
        id: fixture.id,
        round: fixture.roundNumber,
        homeTeam: home?.name ?? 'Unknown team',
        awayTeam: away?.name ?? 'Unknown team',
        date: assignment ? this.formatDate(assignment.date) : 'Unassigned',
        venue: venue?.name ?? (assignment ? 'Unknown venue' : 'Unassigned'),
        status: fixture.status,
      };
    });
  });

  readonly scheduleStatusLabel = computed(() => this.statusLabel(this.leagueState.scheduleStatus()));
  readonly hasSchedule = computed(() => this.leagueState.fixtures().length > 0);
  readonly fairness = this.leagueState.fairnessMetrics;

  generateSchedule(): void {
    if (this.isGenerating()) return;
    if (this.leagueState.fixtures().length > 0) {
      this.dialog.open(ConfirmDialog, {
        width: 'min(440px, calc(100vw - 32px))',
        data: {
          title: 'Regenerate schedule?',
          message: 'A schedule already exists. Generating again will replace the current fixtures and reports. Continue?',
          confirmText: 'Regenerate schedule',
          danger: true,
        },
      }).afterClosed().subscribe(confirmed => {
        if (confirmed) this.runScheduleGeneration();
      });
      return;
    }
    this.runScheduleGeneration();
  }

  private runScheduleGeneration(): void {
    if (this.isGenerating()) return;
    this.isGenerating.set(true);
    this.actionMessage.set('Preparing the scheduler…');
    this.actionTone.set('info');

    // Yield once so the loading state is painted before the synchronous engine runs.
    setTimeout(() => {
      try {
        const result = this.leagueState.generateSchedule();
        if (result.success && result.validation.valid) {
          this.actionTone.set('success');
          this.actionMessage.set(`Schedule generated successfully: ${result.fixtures.length} fixtures assigned.`);
        } else if (result.status === 'INFEASIBLE') {
          this.actionTone.set('error');
          this.actionMessage.set(result.errorMessage || 'The current constraints do not allow a feasible schedule. Review availability and resources.');
        } else {
          this.actionTone.set('warning');
          this.actionMessage.set(result.errorMessage || `Schedule generation finished with status ${this.statusLabel(result.status)}. Review the validation results below.`);
        }
      } catch (error: unknown) {
        this.actionTone.set('error');
        this.actionMessage.set(error instanceof Error ? error.message : 'An unexpected scheduling error occurred.');
      } finally {
        this.isGenerating.set(false);
      }
    }, 40);
  }

  loadSampleLeague(): void {
    this.dialog.open(ConfirmDialog, {
      width: 'min(440px, calc(100vw - 32px))',
      data: {
        title: 'Load sample league?',
        message: 'This replaces the current teams, venues, dates and availability, and clears generated fixtures. Continue?',
        confirmText: 'Load sample league',
        danger: true,
      },
    }).afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.leagueState.loadSampleLeague();
      this.actionTone.set('success');
      this.actionMessage.set('Sample league configuration loaded. Generate a schedule to create fixtures.');
    });
  }

  resetLeague(): void {
    this.dialog.open(ConfirmDialog, {
      width: 'min(440px, calc(100vw - 32px))',
      data: {
        title: 'Reset league?',
        message: 'This restores the original sample league configuration and clears generated fixtures. This action cannot be undone.',
        confirmText: 'Reset league',
        danger: true,
      },
    }).afterClosed().subscribe(confirmed => {
      if (!confirmed) return;
      this.leagueState.resetToSampleData();
      this.actionTone.set('info');
      this.actionMessage.set('League reset to the original sample configuration. Generated fixtures were cleared.');
    });
  }

  statusLabel(status: ScheduleStatus): string {
    const labels: Record<ScheduleStatus, string> = {
      NOT_GENERATED: 'Not generated',
      GENERATING: 'Generating',
      VALID: 'Valid',
      INVALID: 'Invalid',
      INFEASIBLE: 'Infeasible',
      OPTIMIZED: 'Optimized',
    };
    return labels[status];
  }

  private formatDate(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    }).format(date);
  }
}
