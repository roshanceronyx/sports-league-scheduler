
import { TestBed } from '@angular/core/testing';
import { ConstraintStatus } from './constraint-status';

describe('ConstraintStatus', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConstraintStatus]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ConstraintStatus);

    fixture.componentRef.setInput('validation', {
      valid: true,
      totalChecks: 10,
      passedChecks: 10,
      failedChecks: 0,
      errors: [],
      warnings: [],
      validatedAt: new Date().toISOString()
    });

    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
  });
});
