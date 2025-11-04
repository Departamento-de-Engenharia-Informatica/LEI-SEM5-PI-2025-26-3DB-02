import { TestBed } from '@angular/core/testing';

import { StorageAreaService } from './storage-area.service';

describe('StorageAreaService', () => {
  let service: StorageAreaService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageAreaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
