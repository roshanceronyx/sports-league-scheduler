import { TestBed } from '@angular/core/testing';
import { LeagueStateService } from './league-state';

describe('LeagueStateService', () => {
  let service: LeagueStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LeagueStateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});