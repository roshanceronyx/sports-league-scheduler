import { Component, input } from '@angular/core';
import type { ScheduleValidationResult } from '../../../../core/models/league.models';

@Component({
  selector: 'app-constraint-status',
  standalone: true,
  templateUrl: './constraint-status.html',
  styleUrl: './constraint-status.scss',
})
export class ConstraintStatus {
  readonly validation = input.required<ScheduleValidationResult>();
  readonly hasSchedule = input(false);
}
