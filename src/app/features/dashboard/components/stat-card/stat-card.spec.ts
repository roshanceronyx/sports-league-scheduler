
import { TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatCard]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(StatCard);

    // Supply all required inputs before rendering.
    fixture.componentRef.setInput('label', 'Active Teams');
    fixture.componentRef.setInput('value', 6);

    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
  });
});
