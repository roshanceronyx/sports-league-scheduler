import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { LeagueStateService } from '../../../../core/services/league-state';

@Component({
  selector: 'app-availability-management',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatCheckboxModule, MatFormFieldModule, MatSelectModule, MatIconModule, MatSnackBarModule],
  templateUrl: './availability-management.html',
  styleUrl: './availability-management.scss',
})
export class AvailabilityManagement {
  readonly state = inject(LeagueStateService);
  private readonly snack = inject(MatSnackBar);
  readonly entityType = signal<'team' | 'venue'>('team');
  readonly selectedId = signal('');
  readonly unavailableDates = signal<string[]>([]);
  readonly unavailableSlots = signal<string[]>([]);
  readonly selectedEntity = computed(() => this.entityType() === 'team'
    ? this.state.teams().find(x => x.id === this.selectedId())
    : this.state.venues().find(x => x.id === this.selectedId()));
  readonly entityOptions = computed(() => this.entityType() === 'team' ? this.state.teams() : this.state.venues());

  changeType(type: 'team' | 'venue'): void {
    this.entityType.set(type);
    this.selectedId.set('');
    this.unavailableDates.set([]);
    this.unavailableSlots.set([]);
  }

  selectEntity(id: string): void {
    this.selectedId.set(id);
    const entity = this.entityOptions().find(x => x.id === id);
    this.unavailableDates.set([...(entity?.unavailableDateIds ?? [])]);
    this.unavailableSlots.set([...(entity?.unavailableSlotIds ?? [])]);
  }

  toggleDate(id: string, checked: boolean): void {
    this.unavailableDates.update(items => checked ? [...new Set([...items, id])] : items.filter(x => x !== id));
  }

  toggleSlot(id: string, checked: boolean): void {
    this.unavailableSlots.update(items => checked ? [...new Set([...items, id])] : items.filter(x => x !== id));
  }

  save(): void {
    const id = this.selectedId();
    if (!id) return;
    const ok = this.entityType() === 'team'
      ? this.state.configureTeamAvailability(id, this.unavailableDates(), this.unavailableSlots())
      : this.state.configureVenueAvailability(id, this.unavailableDates(), this.unavailableSlots());
    this.snack.open(ok ? 'Availability restrictions saved. Any existing generated schedule has been cleared.' : 'Unable to save availability. Check the selected dates and slots.', 'Close', { duration: 3500 });
  }

  reset(): void {
    this.unavailableDates.set([]);
    this.unavailableSlots.set([]);
  }

  isDateUnavailable(id: string): boolean { return this.unavailableDates().includes(id); }
  isSlotUnavailable(id: string): boolean { return this.unavailableSlots().includes(id); }
}
