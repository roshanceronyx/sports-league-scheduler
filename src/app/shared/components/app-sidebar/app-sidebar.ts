import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavigationItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './app-sidebar.html',
  styleUrl: './app-sidebar.scss',
})
export class AppSidebar {
  readonly closeMenu = output<void>();

  readonly primaryNavigation: NavigationItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: '▦' },
    { label: 'Fixtures', route: '/fixtures', icon: '▤' },
    { label: 'Calendar', route: '/calendar', icon: '▣' },
  ];

  readonly configurationNavigation: NavigationItem[] = [
    { label: 'Teams', route: '/teams', icon: '♧' },
    { label: 'Venues', route: '/venues', icon: '⌖' },
    { label: 'Availability', route: '/availability', icon: '◷' },
  ];

  readonly insightsNavigation: NavigationItem[] = [
    { label: 'Fairness Report', route: '/fairness', icon: '◫' },
  ];

  onNavigate(): void {
    this.closeMenu.emit();
  }
}