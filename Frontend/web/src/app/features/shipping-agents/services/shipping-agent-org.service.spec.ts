import { TestBed } from '@angular/core/testing';

import { ShippingAgentOrgService } from './shipping-agent-org.service';

describe('ShippingAgentOrgService', () => {
  let service: ShippingAgentOrgService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ShippingAgentOrgService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
