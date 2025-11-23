import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RepDeleteComponent } from './delete.component';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

describe('RepDeleteComponent', () => {
  let component: RepDeleteComponent;
  let fixture: ComponentFixture<RepDeleteComponent>;
  let mockService: jasmine.SpyObj<ShippingAgentRepService>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj('ShippingAgentRepService', ['delete']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [RepDeleteComponent],
      providers: [
        { provide: ShippingAgentRepService, useValue: mockService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RepDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // -------------------------------------------------------------
  // Component creation
  // -------------------------------------------------------------

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // -------------------------------------------------------------
  // Form validation
  // -------------------------------------------------------------

  it('should not call service if form is invalid', () => {
    component.form.controls['citizenId'].setValue('');
    component.deleteRep();

    expect(component.error).toBe('Please provide a valid Citizen ID.');
    expect(mockService.delete).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------
  // Confirmation dialog => cancel
  // -------------------------------------------------------------

  it('should stop if user cancels confirmation dialog', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.form.controls['citizenId'].setValue('12345');

    component.deleteRep();

    expect(component.loading).toBeFalse();
    expect(mockService.delete).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------
  // Successful delete
  // -------------------------------------------------------------

  it('should delete representative when confirmed and show success', (done) => {
    spyOn(window, 'confirm').and.returnValue(true);
    // @ts-ignore
    mockService.delete.and.returnValue(of(null));

    component.form.controls['citizenId'].setValue('900000001');

    component.deleteRep();

    expect(mockService.delete).toHaveBeenCalledWith('900000001');
    expect(component.loading).toBeFalse();
    expect(component.success).toBeTrue();

    // redirect after 800ms
    setTimeout(() => {
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agents/reps']);
      done();
    }, 900);
  });

  // -------------------------------------------------------------
  // Error handling: NOT FOUND
  // -------------------------------------------------------------

  it('should show "not found" message for 404', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    mockService.delete.and.returnValue(
      throwError(() => ({ status: 404 }))
    );

    component.form.controls['citizenId'].setValue('999999999');

    component.deleteRep();

    expect(component.error).toBe('Representative not found.');
    expect(component.success).toBeFalse();
  });

  // -------------------------------------------------------------
  // Error handling: general server error
  // -------------------------------------------------------------

  it('should show default error message for other errors', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    mockService.delete.and.returnValue(
      throwError(() => ({ error: { message: 'Server exploded' } }))
    );

    component.form.controls['citizenId'].setValue('111111111');

    component.deleteRep();

    expect(component.error).toBe('Server exploded');
    expect(component.success).toBeFalse();
  });

  // -------------------------------------------------------------
  // Cancel navigation
  // -------------------------------------------------------------

  it('should navigate away on cancelDelete()', () => {
    component.cancelDelete();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agents/reps']);
  });

});
