import { TestBed } from '@angular/core/testing';

import { StorageAreaService } from './storage-area.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('StorageAreaService', () => {
  let service: StorageAreaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ]});
    service = TestBed.inject(StorageAreaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
