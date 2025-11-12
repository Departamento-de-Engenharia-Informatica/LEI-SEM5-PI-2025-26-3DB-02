import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffCreateComponent } from './create.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffCreateComponent', () => {
  let component: OperationalStaffCreateComponent;
  let fixture: ComponentFixture<OperationalStaffCreateComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['create']);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffCreateComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create component and form invalid on load', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call service.create() when form is valid and submit()', () => {
    svc.create.and.returnValue({ subscribe: () => ({}) } as any);

    component.form.setValue({
      id: '0000000100',
      firstName: 'Alice',
      lastName: 'Ops',
      email: 'alice.ops@example.com',
      phoneNumber: '+351910000000',
      availability: 'Active'
    });
    expect(component.form.valid).toBeTrue();

    component.submit();
    expect(svc.create).toHaveBeenCalled();
  });
});
