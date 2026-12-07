import { Component, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Venue } from '../../../../core/models/league.models';
import { LeagueStateService } from '../../../../core/services/league-state';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-venue-management',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './venue-management.html',
  styleUrl: './venue-management.scss',
})
export class VenueManagement {
  readonly state = inject(LeagueStateService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly editingId = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly activeVenues = computed(() => this.state.venues().filter(v => v.active).length);
  readonly surfaces = ['GRASS', 'ARTIFICIAL', 'INDOOR', 'OTHER'] as const;
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(70)]],
    shortName: ['', [Validators.required, Validators.maxLength(30)]],
    address: ['', [Validators.required, Validators.maxLength(120)]],
    city: ['', [Validators.required, Validators.maxLength(50)]],
    capacity: [1000, [Validators.required, Validators.min(1), Validators.max(200000)]],
    surface: ['GRASS' as 'GRASS' | 'ARTIFICIAL' | 'INDOOR' | 'OTHER', Validators.required],
    latitude: [18.5204, [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: [73.8567, [Validators.required, Validators.min(-180), Validators.max(180)]],
    facilities: [''],
  });

  openAdd(): void { this.editingId.set(null); this.form.reset({ name:'', shortName:'', address:'', city:'', capacity:1000, surface:'GRASS', latitude:18.5204, longitude:73.8567, facilities:'' }); this.showForm.set(true); }
  edit(venue: Venue): void {
    this.editingId.set(venue.id);
    this.form.reset({ name:venue.name, shortName:venue.shortName, address:venue.address, city:venue.city, capacity:venue.capacity, surface:venue.surface, latitude:venue.location.latitude, longitude:venue.location.longitude, facilities:venue.facilities.join(', ') });
    this.showForm.set(true);
  }
  cancel(): void { this.showForm.set(false); this.form.reset(); }
  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v=this.form.getRawValue();
    const existing=this.state.venues().find(x=>x.id===this.editingId());
    const duplicate=this.state.venues().some(x=>x.id!==this.editingId() && x.name.trim().toLowerCase()===v.name.trim().toLowerCase());
    if(duplicate){this.snack.open('A venue with this name already exists.','Close',{duration:3000});return;}
    const venue: Venue={id:existing?.id??this.newId(),name:v.name.trim(),shortName:v.shortName.trim(),address:v.address.trim(),city:v.city.trim(),location:{latitude:Number(v.latitude),longitude:Number(v.longitude)},capacity:Number(v.capacity),surface:v.surface,facilities:v.facilities.split(',').map(x=>x.trim()).filter(Boolean),unavailableDateIds:existing?.unavailableDateIds??[],unavailableSlotIds:existing?.unavailableSlotIds??[],active:existing?.active??true};
    const ok=existing?this.state.updateVenue(venue):this.state.addVenue(venue);
    if(ok){this.snack.open(existing?'Venue updated.':'Venue added.','Close',{duration:2300});this.cancel();}else this.snack.open('Unable to save venue.','Close',{duration:3000});
  }
  toggle(venue:Venue):void { if(this.state.setVenueActive(venue.id,!venue.active))this.snack.open(`${venue.name} ${venue.active?'deactivated':'activated'}.`,'Close',{duration:2200}); }
  remove(venue:Venue):void {
    this.dialog.open(ConfirmDialog,{width:'420px',data:{title:'Delete venue?',message:`Delete ${venue.name}? A venue used as a team's home venue or by an existing fixture cannot be deleted.`,confirmText:'Delete venue',danger:true}})
      .afterClosed().subscribe(yes=>{if(!yes)return;const ok=this.state.deleteVenue(venue.id);this.snack.open(ok?'Venue deleted.':'This venue is referenced by a team or fixture and cannot be deleted.','Close',{duration:3500});});
  }
  private newId():string{return `venue-${globalThis.crypto?.randomUUID?.()??Date.now().toString(36)}`;}
}
