import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FixturesCalendar } from './fixtures-calendar';

describe('FixturesCalendar', () => {
  let component: FixturesCalendar;
  let fixture: ComponentFixture<FixturesCalendar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FixturesCalendar],
    }).compileComponents();

    fixture = TestBed.createComponent(FixturesCalendar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
