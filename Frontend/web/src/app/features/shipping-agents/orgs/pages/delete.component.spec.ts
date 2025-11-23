import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrgDeleteComponent } from './delete.component';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { of, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';

describe('OrgDeleteComponent', () => {
  let component: OrgDeleteComponent;
  let fixture: ComponentFixture<OrgDeleteComponent>;
  let mockService: jasmine.SpyObj<ShippingAgentOrgService>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockService = jasmine.createSpyObj('ShippingAgentOrgService', ['delete']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [OrgDeleteComponent, ReactiveFormsModule],
      providers: [
        { provide: ShippingAgentOrgService, useValue: mockService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrgDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // ----------------------------------------------------------

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ----------------------------------------------------------

  it('should not call delete if form is invalid', () => {
    component.form.controls['taxNumber'].setValue('123'); // invalid
    component.deleteOrg();

    expect(mockService.delete).not.toHaveBeenCalled();
    expect(component.error).toBe('Please provide a valid tax number.');
  });

  // ----------------------------------------------------------

  it('should call service.delete() with correct tax number', () => {
    mockService.delete.and.returnValue(of(void 0));

    component.form.controls['taxNumber'].setValue('123456789');
    component.deleteOrg();

    expect(mockService.delete).toHaveBeenCalledWith('123456789');
  });

  // ----------------------------------------------------------

  it('should show success message on successful delete and navigate', (done) => {
    mockService.delete.and.returnValue(of(void 0));

    component.form.controls['taxNumber'].setValue('123456789');
    component.deleteOrg();

    expect(component.loading).toBeFalse();
    expect(component.success).toBe('Organization deleted successfully!');

    // Wait for setTimeout navigation
    setTimeout(() => {
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agent/orgs']);
      done();
    }, 1300);
  });

  // ----------------------------------------------------------

  it('should show error message on delete failure', () => {
    mockService.delete.and.returnValue(
      throwError(() => ({ error: { message: 'Custom backend error' } }))
    );

    component.form.controls['taxNumber'].setValue('123456789');
    component.deleteOrg();

    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Custom backend error');
  });

  // ----------------------------------------------------------

  it('should navigate away on cancel()', () => {
    component.cancel();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agent/orgs']);
  });

});
