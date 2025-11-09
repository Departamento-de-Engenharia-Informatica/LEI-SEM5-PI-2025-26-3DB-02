import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {Router} from '@angular/router';
import { QualificationCreateComponent } from './create.component';
import { QualificationService } from '../services/qualification.service';

describe('QualificationCreateComponent', () => {
  it('should create and navigate back to list', () => {
    const svcStub = { create: jasmine.createSpy().and.returnValue(of({})) };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [QualificationCreateComponent],
      providers: [
        { provide: QualificationService, useValue: svcStub },
        { provide: Router, useValue: routerStub }
      ]
    });

    const fixture = TestBed.createComponent(QualificationCreateComponent);
    const c = fixture.componentInstance;

    c.form.setValue({ description: 'New desc' });
    c.submit();

    expect(svcStub.create).toHaveBeenCalledWith({ description: 'New desc' });
    expect(routerStub.navigate).toHaveBeenCalledWith(['/app/qualifications']);
  });
});
