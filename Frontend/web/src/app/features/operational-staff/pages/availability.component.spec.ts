import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffAvailabilityComponent } from './availability.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffAvailabilityComponent', () => {
  let component: OperationalStaffAvailabilityComponent;
  let fixture: ComponentFixture<OperationalStaffAvailabilityComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['updateAvailability']);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffAvailabilityComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffAvailabilityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and default to Active', () => {
    expect(component).toBeTruthy();
    expect(component.form.value.availability).toBe('Active');
  });

  it('should send window=null for Active', async () => {
    svc.updateAvailability.and.returnValue({ toPromise: async () => ({}), subscribe: () => ({}) } as any);

    component.form.patchValue({ id: '0000000100', availability: 'Active' });
    await component.submit();

    expect(svc.updateAvailability).toHaveBeenCalledWith('0000000100', {
      availability: 'Active',
      window: null
    });
  });

  it('should require window for Unavailable and call service', async () => {
    svc.updateAvailability.and.returnValue({ toPromise: async () => ({}), subscribe: () => ({}) } as any);

    // simula inputs datetime-local (interpretados como local pelo componente)
    component.form.patchValue({
      id: '0000000101',
      availability: 'Unavailable',
      windowStart: '2025-11-10T08:00',
      windowEnd: '2025-11-10T12:00',
      windowReason: 'Leave',
      windowKind: 'Leave'
    });

    await component.submit();
    expect(svc.updateAvailability).toHaveBeenCalled();
  });
});
