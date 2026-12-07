import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConstraintStatus } from './constraint-status';

describe('ConstraintStatus', () => {
  let component: ConstraintStatus;
  let fixture: ComponentFixture<ConstraintStatus>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConstraintStatus],
    }).compileComponents();

    fixture = TestBed.createComponent(ConstraintStatus);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
