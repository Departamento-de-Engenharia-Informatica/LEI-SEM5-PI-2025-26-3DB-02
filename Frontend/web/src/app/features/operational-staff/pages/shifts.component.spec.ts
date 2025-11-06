import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffShiftsComponent } from './shifts.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffShiftsComponent', () => {
  let component: OperationalStaffShiftsComponent;
  let fixture: ComponentFixture<OperationalStaffShiftsComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['addShift', 'removeShift']);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffShiftsComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffShiftsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and invalid form initially', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call addShift() with built payload', () => {
    svc.addShift.and.returnValue({ subscribe: () => ({}) } as any);

    component.form.setValue({
      id: '0000000100',
      start: '2025-11-10T06:00',
      end: '2025-11-10T14:00',
      until: '',
      recurrence: 'None'
    });

    component.add();
    expect(svc.addShift).toHaveBeenCalled();
  });

  it('should call removeShift() after confirm', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    svc.removeShift.and.returnValue({ subscribe: () => ({}) } as any);

    component.form.setValue({
      id: '0000000100',
      start: '2025-11-10T06:00',
      end: '2025-11-10T14:00',
      until: '',
      recurrence: 'Weekly'
    });

    component.remove();
    expect(svc.removeShift).toHaveBeenCalled();
  });
});
