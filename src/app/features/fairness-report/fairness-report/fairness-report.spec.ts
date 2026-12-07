import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FairnessReport } from './fairness-report';

describe('FairnessReport', () => {
  let component: FairnessReport;
  let fixture: ComponentFixture<FairnessReport>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FairnessReport],
    }).compileComponents();

    fixture = TestBed.createComponent(FairnessReport);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
