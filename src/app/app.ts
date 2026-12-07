import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AppHeader } from './shared/components/app-header/app-header';
import { AppSidebar } from './shared/components/app-sidebar/app-sidebar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppHeader, AppSidebar],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}