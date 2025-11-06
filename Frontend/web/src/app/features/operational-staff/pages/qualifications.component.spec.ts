import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffQualificationsComponent } from './qualifications.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffQualificationsComponent', () => {
  let component: OperationalStaffQualificationsComponent;
  let fixture: ComponentFixture<OperationalStaffQualificationsComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['addQualification', 'removeQualification']);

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

  it('should call addQualification()', () => {
    svc.addQualification.and.returnValue({ subscribe: () => ({}) } as any);
    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    component.add();
    expect(svc.addQualification).toHaveBeenCalledWith('0000000100', 'Q-STS-OP');
  });

  it('should call removeQualification() after confirm', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    svc.removeQualification.and.returnValue({ subscribe: () => ({}) } as any);
    component.form.setValue({ id: '0000000100', qualificationId: 'Q-STS-OP' });
    component.remove();
    expect(svc.removeQualification).toHaveBeenCalledWith('0000000100', 'Q-STS-OP');
  });
});
