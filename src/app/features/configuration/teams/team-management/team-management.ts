import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Team } from '../../../../core/models/league.models';
import { LeagueStateService } from '../../../../core/services/league-state';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-team-management',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './team-management.html',
  styleUrl: './team-management.scss',
})
export class TeamManagement {
  readonly state = inject(LeagueStateService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly editingId = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly activeTeams = computed(() => this.state.teams().filter(t => t.active).length);
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    shortName: ['', [Validators.required, Validators.maxLength(5), Validators.pattern(/^[A-Za-z0-9]+$/)]],
    city: ['', [Validators.required, Validators.maxLength(60)]],
    latitude: [18.5204, [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: [73.8567, [Validators.required, Validators.min(-180), Validators.max(180)]],
    homeVenueId: ['', Validators.required],
  });

  openAdd(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', shortName: '', city: '', latitude: 18.5204, longitude: 73.8567, homeVenueId: this.state.venues().find(v => v.active)?.id ?? '' });
    this.showForm.set(true);
  }

  edit(team: Team): void {
    this.editingId.set(team.id);
    this.form.reset({ name: team.name, shortName: team.shortName, city: team.city, latitude: team.location.latitude, longitude: team.location.longitude, homeVenueId: team.homeVenueId });
    this.showForm.set(true);
  }

  cancel(): void { this.showForm.set(false); this.form.reset(); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const duplicate = this.state.teams().some(t => t.id !== this.editingId() && (t.name.trim().toLowerCase() === value.name.trim().toLowerCase() || t.shortName.toLowerCase() === value.shortName.trim().toLowerCase()));
    if (duplicate) { this.snack.open('A team with this name or short code already exists.', 'Close', { duration: 3500 }); return; }
    const existing = this.state.teams().find(t => t.id === this.editingId());
    const team: Team = {
      id: existing?.id ?? this.newId('team'), name: value.name.trim(), shortName: value.shortName.trim().toUpperCase(), city: value.city.trim(),
      location: { latitude: Number(value.latitude), longitude: Number(value.longitude) }, homeVenueId: value.homeVenueId,
      unavailableDateIds: existing?.unavailableDateIds ?? [], unavailableSlotIds: existing?.unavailableSlotIds ?? [], active: existing?.active ?? true,
    };
    const ok = existing ? this.state.updateTeam(team) : this.state.addTeam(team);
    if (ok) { this.snack.open(existing ? 'Team updated.' : 'Team added.', 'Close', { duration: 2500 }); this.cancel(); }
    else this.snack.open('Unable to save team. Check the details and try again.', 'Close', { duration: 3500 });
  }

  toggle(team: Team): void {
    const ok = this.state.setTeamActive(team.id, !team.active);
    if (ok) this.snack.open(`${team.name} ${team.active ? 'deactivated' : 'activated'}.`, 'Close', { duration: 2200 });
  }

  remove(team: Team): void {
    this.dialog.open(ConfirmDialog, { width: '420px', data: { title: 'Delete team?', message: `Delete ${team.name}? This action cannot be undone. Teams referenced by existing fixtures cannot be deleted.`, confirmText: 'Delete team', danger: true } })
      .afterClosed().subscribe(confirmed => {
        if (!confirmed) return;
        const ok = this.state.deleteTeam(team.id);
        this.snack.open(ok ? 'Team deleted.' : 'This team is referenced by a fixture and cannot be deleted.', 'Close', { duration: 3500 });
      });
  }

  homeVenueName(id: string): string { return this.state.venues().find(v => v.id === id)?.name ?? 'Unassigned'; }

  private newId(prefix: string): string { return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`; }
}

