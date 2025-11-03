import { TestBed } from '@angular/core/testing';

import { ShippingAgentRepService } from './shipping-agent-rep.service';

describe('ShippingAgentRepService', () => {
  let service: ShippingAgentRepService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShippingAgentRepService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
