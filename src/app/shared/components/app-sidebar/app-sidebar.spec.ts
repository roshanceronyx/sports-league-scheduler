
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppSidebar } from './app-sidebar';

describe('AppSidebar', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppSidebar],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(AppSidebar);
    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
  });
});
