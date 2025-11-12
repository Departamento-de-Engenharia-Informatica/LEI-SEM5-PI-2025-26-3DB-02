import { TestBed } from '@angular/core/testing';

import { VesselVisitService } from './vessel-visit.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('VesselVisitService', () => {
  let service: VesselVisitService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(VesselVisitService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
