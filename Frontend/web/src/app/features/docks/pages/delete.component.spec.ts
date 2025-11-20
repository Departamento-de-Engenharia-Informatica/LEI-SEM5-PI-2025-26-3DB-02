import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { DockDeleteComponent } from './delete.component';
import { DockService } from '../services/dock.service';
import { DockDto } from '../models/dock.dto';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder } from '@angular/forms';

const MOCK_DOCKS: DockDto[] = [
  { id: 'D1', name: { firstName: 'Dock', lastName: 'One' }, location: { terminalName: 'T1', berthCode: 'B1' }, availability: 'Active', allowedVesselTypes: [], resources: [], lengthM: 10, depthM: 5, maxDraftM: 4 },
  { id: 'D2', name: { firstName: 'Dock', lastName: 'Two' }, location: { terminalName: 'T2', berthCode: 'B2' }, availability: 'Active', allowedVesselTypes: [], resources: [], lengthM: 20, depthM: 10, maxDraftM: 8 },
];
const DOCK_ID_TO_DELETE = 'D1';
const NAVIGATION_ROUTE = ['/app/docks/delete'];


describe('DockDeleteComponent', () => {
  let component: DockDeleteComponent;
  let fixture: ComponentFixture<DockDeleteComponent>;
  let dockServiceSpy: jasmine.SpyObj<DockService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let confirmSpy: jasmine.Spy;
  let alertSpy: jasmine.Spy;

  beforeEach(async () => {
    dockServiceSpy = jasmine.createSpyObj('DockService', ['listAll', 'delete']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [DockDeleteComponent],
      providers: [
        FormBuilder,
        { provide: DockService, useValue: dockServiceSpy },
        { provide: Router, useValue: routerSpy },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DockDeleteComponent);
    component = fixture.componentInstance;

    confirmSpy = spyOn(window, 'confirm');
    alertSpy = spyOn(window, 'alert');

    dockServiceSpy.listAll.and.returnValue(of(MOCK_DOCKS));
    component.ngOnInit();
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load dock list on ngOnInit successfully', fakeAsync(() => {
    flush();
    expect(component.docks.length).toBe(2);
    expect(component.errorMessage).toBeNull();
  }));

  it('should set errorMessage if dock list fails to load on ngOnInit', fakeAsync(() => {
    dockServiceSpy.listAll.and.returnValue(throwError(() => new Error('API down')));
    component.ngOnInit();
    flush();
    expect(component.errorMessage).toBe('Failed to load docks.');
  }));

  it('should return if form is invalid', () => {
    component.form.get('id')?.setValue('');
    component.submit();

    expect(dockServiceSpy.delete).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('should return if user cancels confirmation', () => {
    component.form.get('id')?.setValue(DOCK_ID_TO_DELETE);
    confirmSpy.and.returnValue(false);

    component.submit();

    expect(dockServiceSpy.delete).not.toHaveBeenCalled();
    expect(confirmSpy).toHaveBeenCalled();
  });

  it('should delete, show success message, and navigate on confirmation success', fakeAsync(() => {
    component.form.get('id')?.setValue(DOCK_ID_TO_DELETE);
    confirmSpy.and.returnValue(true);

    dockServiceSpy.delete.and.returnValue(of(void 0));

    component.submit();
    flush();

    expect(dockServiceSpy.delete).toHaveBeenCalledWith(DOCK_ID_TO_DELETE);
    expect(component.successMessage).toContain('deleted successfully');
    expect(component.errorMessage).toBeNull();
    expect(alertSpy).toHaveBeenCalledWith(`Dock "${DOCK_ID_TO_DELETE}" deleted successfully.`);
    expect(routerSpy.navigate).toHaveBeenCalledWith(NAVIGATION_ROUTE);
  }));

  it('should show error message and alert if deletion fails', fakeAsync(() => {
    component.form.get('id')?.setValue(DOCK_ID_TO_DELETE);
    confirmSpy.and.returnValue(true);

    const mockError = new HttpErrorResponse({
      error: { message: 'Dock not found' },
      status: 404,
    });

    dockServiceSpy.delete.and.returnValue(throwError(() => mockError));

    component.submit();
    flush();

    expect(dockServiceSpy.delete).toHaveBeenCalled();
    expect(component.errorMessage).toBe('Dock not found');
    expect(component.successMessage).toBeNull();
    expect(alertSpy).toHaveBeenCalledWith('Dock not found');
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  }));

  it('should navigate on cancel()', () => {
    component.cancel();
    expect(routerSpy.navigate).toHaveBeenCalledWith(NAVIGATION_ROUTE);
  });
});
