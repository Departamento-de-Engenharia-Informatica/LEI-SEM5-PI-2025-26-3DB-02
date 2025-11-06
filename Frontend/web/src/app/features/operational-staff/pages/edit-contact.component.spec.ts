import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';

import { OperationalStaffEditContactComponent } from './edit-contact.component';
import { OperationalStaffService } from '../services/operational-staff.service';

describe('OperationalStaffEditContactComponent', () => {
  let component: OperationalStaffEditContactComponent;
  let fixture: ComponentFixture<OperationalStaffEditContactComponent>;
  let svc: jasmine.SpyObj<OperationalStaffService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj('OperationalStaffService', ['updateContact']);

    await TestBed.configureTestingModule({
      imports: [
        OperationalStaffEditContactComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: OperationalStaffService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(OperationalStaffEditContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and form invalid on load', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call service.updateContact() when id + at least one field provided', async () => {
    svc.updateContact.and.returnValue({ toPromise: async () => ({}), subscribe: () => ({}) } as any);

    component.form.patchValue({ id: '0000000100', email: 'new@example.com' });
    await component.submit();

    expect(svc.updateContact).toHaveBeenCalledWith('0000000100', { email: 'new@example.com' });
  });
});
