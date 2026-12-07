import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, inject, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import type { FixtureFilters as Filters, MatchStatus } from '../../../../core/models/league.models';
import { LeagueStateService } from '../../../../core/services/league-state';

@Component({ selector: 'app-fixture-filters', standalone: true, imports: [CommonModule, FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule], templateUrl: './fixture-filters.html', styleUrl: './fixture-filters.scss' })
export class FixtureFilters {
  readonly state = inject(LeagueStateService);
  readonly statuses: (MatchStatus | 'ALL')[] = ['ALL', 'UNASSIGNED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'];
  readonly rounds = computed(() => [...new Set(this.state.fixtures().map(f => f.roundNumber))].sort((a, b) => a - b));
  filters: Filters = { teamId: null, venueId: null, dateId: null, roundNumber: null, status: 'ALL' };
  @Output() filtersChange = new EventEmitter<Filters>();
  update(): void { this.filtersChange.emit({ ...this.filters }); }
  clear(): void { this.filters = { teamId: null, venueId: null, dateId: null, roundNumber: null, status: 'ALL' }; this.update(); }
}
