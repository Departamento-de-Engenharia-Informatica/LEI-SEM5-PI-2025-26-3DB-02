import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import {DockDeleteComponent} from './delete.component';
import {DockService} from '../services/dock.service';

describe('DockDeleteComponent', () => {
  let confirmSpy: jasmine.Spy;

  beforeEach(() => {
    confirmSpy = spyOn(window, 'confirm');
  });

  it('should delete and navigate when confirmed', () => {
    confirmSpy.and.returnValue(true);

    const svcStub = { delete: jasmine.createSpy().and.returnValue(of(void 0)) };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [DockDeleteComponent],
      providers: [
        { provide: DockService, useValue: svcStub },
        { provide: Router, useValue: routerStub },
      ]
    });
  });
});
