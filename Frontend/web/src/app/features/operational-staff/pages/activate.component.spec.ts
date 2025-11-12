import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffActivateComponent } from './activate.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffActivateComponent', () => {
  let component: OperationalStaffActivateComponent;
  let fixture: ComponentFixture<OperationalStaffActivateComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['activate', 'deactivate']);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffActivateComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffActivateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and form invalid on load', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call deactivate()', () => {
    svc.deactivate.and.returnValue({ subscribe: () => ({}) } as any);
    component.form.patchValue({ id: '0000000100' });
    component.deactivate();
    expect(svc.deactivate).toHaveBeenCalledWith('0000000100');
  });

  it('should call activate()', () => {
    svc.activate.and.returnValue({ subscribe: () => ({}) } as any);
    component.form.patchValue({ id: '0000000100' });
    component.activate();
    expect(svc.activate).toHaveBeenCalledWith('0000000100');
  });
});
