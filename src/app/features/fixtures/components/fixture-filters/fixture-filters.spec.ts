import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FixtureFilters } from './fixture-filters';

describe('FixtureFilters', () => {
  let component: FixtureFilters;
  let fixture: ComponentFixture<FixtureFilters>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FixtureFilters],
    }).compileComponents();

    fixture = TestBed.createComponent(FixtureFilters);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
