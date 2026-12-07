import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TeamFairnessTable } from './team-fairness-table';

describe('TeamFairnessTable', () => {
  let component: TeamFairnessTable;
  let fixture: ComponentFixture<TeamFairnessTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeamFairnessTable],
    }).compileComponents();

    fixture = TestBed.createComponent(TeamFairnessTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
