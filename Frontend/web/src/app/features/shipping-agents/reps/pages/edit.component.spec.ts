import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RepEditComponent } from './edit.component';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ShippingAgentRepDto } from '../models/shipping-agent-rep.dto';

describe('RepEditComponent', () => {
  let component: RepEditComponent;
  let fixture: ComponentFixture<RepEditComponent>;

  // Corrected spy type
  let mockService: {
    getByCitizenId: jasmine.Spy<(id: string) => any>;
    update: jasmine.Spy<(id: string, dto: ShippingAgentRepDto) => any>;
  };

  let mockRouter: jasmine.SpyObj<Router>;

  const existingRep: ShippingAgentRepDto = {
    citizenId: '900000001',
    name: { firstName: 'Alice', lastName: 'Ever' },
    nationality: 'Portuguese',
    org: { entityID: '123456789' },
    scalingRequest: {
      id: 'SR01',
      description: 'Old desc',
      status: 'Pending'
    }
  };

  beforeEach(async () => {

    // Manually controlled spies (FIX for the TS2345 problem)
    mockService = {
      getByCitizenId: jasmine.createSpy('getByCitizenId'),
      update: jasmine.createSpy('update')
    };

    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [RepEditComponent],
      providers: [
        { provide: ShippingAgentRepService, useValue: mockService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RepEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // -----------------------------------------------------
  // Component loads
  // -----------------------------------------------------

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // -----------------------------------------------------
  // Form invalid
  // -----------------------------------------------------

  it('should not update if the form is invalid', () => {
    component.form.controls['citizenId'].setValue('');
    component.updateRep();

    expect(component.error).toBe('Please fill the Citizen ID.');
    expect(mockService.getByCitizenId).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------
  // No existing rep found
  // -----------------------------------------------------

  it('should stop if getByCitizenId returns null', () => {
    mockService.getByCitizenId.and.returnValue(of(null));  // NOW VALID

    component.form.controls['citizenId'].setValue('900000001');
    component.updateRep();

    expect(mockService.update).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------
  // Successful update
  // -----------------------------------------------------

  it('should update and navigate on success', (done) => {

    mockService.getByCitizenId.and.returnValue(of(existingRep));
    mockService.update.and.returnValue(of(null));

    component.form.controls['citizenId'].setValue('900000001');
    component.form.controls['name'].setValue('Alice Updated');
    component.form.controls['org'].setValue('987654321');
    component.form.controls['scalingRequestDescription'].setValue('New desc');
    component.form.controls['scalingRequestStatus'].setValue('Approved');

    component.updateRep();

    expect(mockService.getByCitizenId).toHaveBeenCalledWith('900000001');

    const dtoSent = mockService.update.calls.mostRecent().args[1];

    expect(dtoSent.name.firstName).toBe('Alice');
    expect(dtoSent.name.lastName).toBe('Updated');
    expect(dtoSent.org.entityID).toBe('987654321');
    expect(dtoSent.scalingRequest.description).toBe('New desc');
    expect(dtoSent.scalingRequest.status).toBe('Approved');
    expect(dtoSent.scalingRequest.id).toBe('SR01'); // unchanged

    expect(component.success).toBe('Representative updated successfully!');

    setTimeout(() => {
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agents/reps']);
      done();
    }, 1300);
  });

  // -----------------------------------------------------
  // Error on update
  // -----------------------------------------------------

  it('should show error if update fails', () => {
    mockService.getByCitizenId.and.returnValue(of(existingRep));

    mockService.update.and.returnValue(
      throwError(() => ({ error: { message: 'Update failed' } }))
    );

    component.form.controls['citizenId'].setValue('900000001');
    component.updateRep();

    expect(component.error).toBe('Update failed');
  });

  // -----------------------------------------------------
  // Cancel navigation
  // -----------------------------------------------------

  it('should navigate on cancelEdit()', () => {
    component.cancelEdit();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agents/reps']);
  });

});
