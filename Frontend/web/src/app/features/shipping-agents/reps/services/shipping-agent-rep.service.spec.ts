import { TestBed } from '@angular/core/testing';

import { ShippingAgentRepService } from './shipping-agent-rep.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('ShippingAgentRepService', () => {
  let service: ShippingAgentRepService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(ShippingAgentRepService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
