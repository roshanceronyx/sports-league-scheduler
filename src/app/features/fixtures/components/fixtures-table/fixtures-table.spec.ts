import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FixturesTable } from './fixtures-table';

describe('FixturesTable', () => {
  let component: FixturesTable;
  let fixture: ComponentFixture<FixturesTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FixturesTable],
    }).compileComponents();

    fixture = TestBed.createComponent(FixturesTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
