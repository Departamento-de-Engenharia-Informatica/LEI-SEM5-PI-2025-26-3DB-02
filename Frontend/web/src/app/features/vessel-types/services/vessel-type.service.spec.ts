import { TestBed } from '@angular/core/testing';

import { VesselTypeService } from './vessel-type.service';

describe('VesselTypeService', () => {
  let service: VesselTypeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(VesselTypeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
