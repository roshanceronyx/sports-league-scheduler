import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FairnessChart } from './fairness-chart';

describe('FairnessChart', () => {
  let component: FairnessChart;
  let fixture: ComponentFixture<FairnessChart>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FairnessChart],
    }).compileComponents();

    fixture = TestBed.createComponent(FairnessChart);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
