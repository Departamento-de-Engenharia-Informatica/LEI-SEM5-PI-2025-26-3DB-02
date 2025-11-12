import { TestBed } from '@angular/core/testing';

import { DockService } from './dock.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';
import {HomeComponent} from '../../home/home.component';

describe('DockService', () => {
  let service: DockService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
        HomeComponent
      ]
    });
    service = TestBed.inject(DockService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
