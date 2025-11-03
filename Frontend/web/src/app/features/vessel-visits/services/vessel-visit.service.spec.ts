import { TestBed } from '@angular/core/testing';

import { VesselVisitService } from './vessel-visit.service';

describe('VesselVisitService', () => {
  let service: VesselVisitService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VesselVisitService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
