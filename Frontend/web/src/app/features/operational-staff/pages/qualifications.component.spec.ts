import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { OperationalStaffQualificationsComponent } from './qualifications.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffQualificationsComponent', () => {
  let component: OperationalStaffQualificationsComponent;
  let fixture: ComponentFixture<OperationalStaffQualificationsComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', [
      'getById', 'addQualification', 'removeQualification'
    ]);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffQualificationsComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffQualificationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and have invalid form initially', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call addQualification()', async () => {
    // @ts-ignore
    svc.getById.and.returnValue(of({
      id: '0000000100',
      qualifications: []
    }));

    // @ts-ignore
    svc.addQualification.and.returnValue(of(void 0));

    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    await component.add();

    expect(svc.addQualification).toHaveBeenCalledWith('0000000100', 'Q-STS-OP');
  });

  it('should call removeQualification() after confirm', async () => {
    spyOn(window, 'confirm').and.returnValue(true);
    // @ts-ignore
    svc.getById.and.returnValue(of({
      id: '0000000100',
      qualifications: ['Q-STS-OP']
    }));
    // @ts-ignore
    svc.removeQualification.and.returnValue(of(void 0));

    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    await component.remove();

    expect(svc.removeQualification).toHaveBeenCalledWith('0000000100', 'Q-STS-OP');
  });

  it('should NOT call addQualification() if staff already has it', async () => {
    // @ts-ignore
    svc.getById.and.returnValue(of({
      id: '0000000100',
      qualifications: ['Q-STS-OP']
    }));
    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    await component.add();
    expect(svc.addQualification).not.toHaveBeenCalled();
  });

  it('should show error if getById fails on remove', async () => {
    svc.getById.and.returnValue(throwError(() => ({ status: 500 })));
    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    await component.remove();
    expect(svc.removeQualification).not.toHaveBeenCalled();
  });
});
