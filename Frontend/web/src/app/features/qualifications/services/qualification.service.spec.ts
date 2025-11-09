import { TestBed } from '@angular/core/testing';

import { QualificationService } from './qualification.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('QualificationService', () => {
  let service: QualificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(QualificationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
