import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VveCompleteComponent } from './vve-complete.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import {of, Subject, throwError} from 'rxjs';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

describe('VveCompleteComponent', () => {
  let component: VveCompleteComponent;
  let fixture: ComponentFixture<VveCompleteComponent>;
  let serviceSpy: jasmine.SpyObj<VesselVisitExecutionService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('VesselVisitExecutionService', ['listAll', 'complete']);

    await TestBed.configureTestingModule({
      imports: [VveCompleteComponent, FormsModule],
      providers: [
        { provide: VesselVisitExecutionService, useValue: spy }
      ]
    }).compileComponents();

    serviceSpy = TestBed.inject(VesselVisitExecutionService) as jasmine.SpyObj<VesselVisitExecutionService>;
    fixture = TestBed.createComponent(VveCompleteComponent);
    component = fixture.componentInstance;
  });

  it('should load active executions on init', () => {
    const mockList = [
      { id: '1', status: 'in_progress' } as any,
      { id: '2', status: 'completed' } as any
    ];
    serviceSpy.listAll.and.returnValue(of(mockList));

    fixture.detectChanges();

    expect(component.availableVves.length).toBe(1);
    expect(component.availableVves[0].id).toBe('1');
  });

  it('should show success alert when onComplete succeeds', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    serviceSpy.complete.and.returnValue(of({} as any));
    serviceSpy.listAll.and.returnValue(of([]));

    component.vveId = 'EXE-100';
    component.unberthTime = '2025-12-26T10:00';
    component.departureTime = '2025-12-26T12:00';

    component.onComplete();

    expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({
      icon: 'success',
      title: 'Success!'
    }));
    expect(component.vveId).toBe('');
  });

  it('should show error alert when onComplete fails (e.g. pending tasks)', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    const errorResponse = { error: { error: 'Pending cargo operations found.' } };
    serviceSpy.complete.and.returnValue(throwError(() => errorResponse));

    component.vveId = 'EXE-100';
    component.unberthTime = '2025-12-26T10:00';
    component.departureTime = '2025-12-26T12:00';

    component.onComplete();

    expect(swalSpy).toHaveBeenCalled();
  });

  it('should reset the form fields when resetForm is called', () => {
    component.vveId = 'EXE-100';
    component.unberthTime = '2025-12-26T10:00';
    component.departureTime = '2025-12-26T12:00';
    component.resetForm();

    expect(component.vveId).toBe('');
    expect(component.unberthTime).toBe('');
    expect(component.departureTime).toBe('');
  });

  it('should toggle loading state during the complete execution process', () => {
    const completeSubject = new Subject<any>();
    serviceSpy.complete.and.returnValue(completeSubject.asObservable());
    serviceSpy.listAll.and.returnValue(of([]));

    component.vveId = 'EXE-TEST';
    component.unberthTime = '2025-12-26T10:00';
    component.departureTime = '2025-12-26T12:00';
    component.onComplete();

    expect(component.loading).toBeTrue();

    completeSubject.next({ id: 'any' });
    completeSubject.complete();

    expect(component.loading).toBeFalse();
  });
});
