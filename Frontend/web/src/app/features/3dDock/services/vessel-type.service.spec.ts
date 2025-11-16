import { TestBed } from '@angular/core/testing';

import { VesselTypeService } from './vessel-type.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('VesselTypeService', () => {
  let service: VesselTypeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(VesselTypeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
