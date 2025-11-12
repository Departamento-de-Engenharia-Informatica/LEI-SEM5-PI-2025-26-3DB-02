import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { QualificationEditComponent } from './edit.component';
import { QualificationService } from '../services/qualification.service';

describe('QualificationEditComponent', () => {
  it('should fetch current, merge fields, update and navigate', async () => {
    const svcStub = {
      getById: jasmine.createSpy().and.returnValue(of({ id: 'Q1', description: 'Old desc' })),
      update: jasmine.createSpy().and.returnValue(of({ id: 'Q1', description: 'New desc' })),
    };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [QualificationEditComponent],
      providers: [
        { provide: QualificationService, useValue: svcStub },
        { provide: Router, useValue: routerStub },
      ]
    });

    const fixture = TestBed.createComponent(QualificationEditComponent);
    const c = fixture.componentInstance;

    // @ts-ignore
    c.form.patchValue({ currentId: 'Q1', newId: '', description: 'New desc' });

    await c.submit();

    expect(svcStub.getById).toHaveBeenCalledWith('Q1');
    expect(svcStub.update).toHaveBeenCalledWith('Q1', { id: 'Q1', description: 'New desc' });
    expect(routerStub.navigate).toHaveBeenCalledWith(['/app/qualifications']);
  });
});
