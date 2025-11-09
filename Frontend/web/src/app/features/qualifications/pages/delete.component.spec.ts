import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { QualificationDeleteComponent } from './delete.component';
import { QualificationService } from '../services/qualification.service';

describe('QualificationDeleteComponent', () => {
  let confirmSpy: jasmine.Spy;

  beforeEach(() => {
    confirmSpy = spyOn(window, 'confirm');
  });

  it('should delete and navigate when confirmed', () => {
    confirmSpy.and.returnValue(true);

    const svcStub = { delete: jasmine.createSpy().and.returnValue(of(void 0)) };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [QualificationDeleteComponent],
      providers: [
        { provide: QualificationService, useValue: svcStub },
        { provide: Router, useValue: routerStub },
      ]
    });

    const fixture = TestBed.createComponent(QualificationDeleteComponent);
    const c = fixture.componentInstance;

    c.form.setValue({ id: 'Q-TRK-DRV' });
    c.submit();

    expect(confirmSpy).toHaveBeenCalled();
    expect(svcStub.delete).toHaveBeenCalledWith('Q-TRK-DRV');
    expect(routerStub.navigate).toHaveBeenCalledWith(['/app/qualifications']);
  });

  it('should NOT delete when user cancels', () => {
    confirmSpy.and.returnValue(false);

    const svcStub = { delete: jasmine.createSpy() };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [QualificationDeleteComponent],
      providers: [
        { provide: QualificationService, useValue: svcStub },
        { provide: Router, useValue: routerStub },
      ]
    });

    const fixture = TestBed.createComponent(QualificationDeleteComponent);
    const c = fixture.componentInstance;

    c.form.setValue({ id: 'Q-TRK-DRV' });
    c.submit();

    expect(svcStub.delete).not.toHaveBeenCalled();
    expect(routerStub.navigate).not.toHaveBeenCalled();
  });
});
