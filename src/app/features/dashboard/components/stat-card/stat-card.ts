import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss',
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly detail = input<string>('');
  readonly icon = input<string>('•');
  readonly tone = input<'navy' | 'gold' | 'blue' | 'green' | 'slate'>('navy');
}
