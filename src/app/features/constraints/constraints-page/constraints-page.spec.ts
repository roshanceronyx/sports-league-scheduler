import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConstraintsPage } from './constraints-page';

describe('ConstraintsPage', () => {
  let component: ConstraintsPage;
  let fixture: ComponentFixture<ConstraintsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConstraintsPage],
    }).compileComponents();

    fixture = TestBed.createComponent(ConstraintsPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
