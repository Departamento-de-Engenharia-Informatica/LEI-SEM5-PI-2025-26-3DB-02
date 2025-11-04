import { TestBed } from '@angular/core/testing';

import { OperationalStaffService } from './operational-staff.service';

describe('OperationalStaffService', () => {
  let service: OperationalStaffService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OperationalStaffService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
