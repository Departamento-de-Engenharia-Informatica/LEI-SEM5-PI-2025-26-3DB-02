import { TestBed } from '@angular/core/testing';

import { ShippingAgentOrgService } from './shipping-agent-org.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('ShippingAgentOrgService', () => {
  let service: ShippingAgentOrgService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(ShippingAgentOrgService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
