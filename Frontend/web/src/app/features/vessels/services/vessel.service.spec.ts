import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { VesselService } from './vessel.service';
import {RouterTestingModule} from '@angular/router/testing';

describe('VesselService', () => {
  let service: VesselService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(VesselService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
