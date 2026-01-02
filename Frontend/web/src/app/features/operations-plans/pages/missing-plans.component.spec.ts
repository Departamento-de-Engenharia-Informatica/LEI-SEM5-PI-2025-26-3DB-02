import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { MissingPlansComponent } from './missing-plans.component';
import { OperationsPlansService } from '../services/operation-plans.service';
import { of, Subject, throwError } from 'rxjs';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

describe('MissingPlansComponent', () => {
  let component: MissingPlansComponent;
  let fixture: ComponentFixture<MissingPlansComponent>;
  let serviceSpy: jasmine.SpyObj<OperationsPlansService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('OperationsPlansService', [
      'listMissingPlans',
      'regeneratePlansForDay'
    ]);

    await TestBed.configureTestingModule({
      imports: [MissingPlansComponent, FormsModule],
      providers: [{ provide: OperationsPlansService, useValue: spy }]
    }).compileComponents();

    serviceSpy = TestBed.inject(OperationsPlansService) as jasmine.SpyObj<OperationsPlansService>;
    fixture = TestBed.createComponent(MissingPlansComponent);
    component = fixture.componentInstance;
  });

  it('should not load missing plans on init', () => {
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));
    fixture.detectChanges();

    expect(serviceSpy.listMissingPlans).not.toHaveBeenCalled();
    expect(component.missingByDay.length).toBe(0);
  });

  it('should load missing plans when loadMissingPlans is called', fakeAsync(() => {
    component.selectedDay = '2026-01-01';

    serviceSpy.listMissingPlans.and.returnValue(of([
      {
        vvnId: 'VVN-1',
        vesselId: 'V-1',
        targetDay: '2026-01-01',
        eta: '2026-01-01T08:00:00Z',
        status: 'PENDING'
      }
    ] as any));

    fixture.detectChanges();

    component.loadMissingPlans();
    tick();
    fixture.detectChanges();

    expect(serviceSpy.listMissingPlans).toHaveBeenCalledWith('2026-01-01');
    expect(component.missingByDay.length).toBe(1);
    expect(component.missingByDay[0].day).toBe('2026-01-01');
    expect(component.totalMissing()).toBe(1);
  }));

  it('should show empty state when there are no missing plans', fakeAsync(() => {
    component.selectedDay = '2026-01-01';
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    fixture.detectChanges();

    component.loadMissingPlans();
    tick();
    fixture.detectChanges();

    expect(component.missingByDay.length).toBe(0);
    expect(component.totalMissing()).toBe(0);
  }));

  it('should show error alert when loadMissingPlans fails', fakeAsync(() => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    component.selectedDay = '2026-01-01';

    serviceSpy.listMissingPlans.and.returnValue(
      throwError(() => ({ error: { error: 'Boom' } }))
    );

    fixture.detectChanges();

    component.loadMissingPlans();
    tick();
    fixture.detectChanges();

    expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({
      icon: 'error',
      title: 'Error'
    }));
  }));

  it('should call regenerate endpoint after confirmation', fakeAsync(() => {
    spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

    serviceSpy.regeneratePlansForDay.and.returnValue(of({
      date: '2026-01-01',
      algorithm: 'daily',
      createdBy: 'ui-user@example.com',
      createdAt: '2026-01-01T10:00:00Z'
    } as any));

    component.selectedDay = '2026-01-01';
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    fixture.detectChanges();

    component.regenerate('2026-01-01');
    tick();
    fixture.detectChanges();

    expect(serviceSpy.regeneratePlansForDay).toHaveBeenCalledWith(jasmine.objectContaining({
      date: '2026-01-01'
    }));
  }));

  it('should not call regenerate endpoint if confirmation is canceled', fakeAsync(() => {
    spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: false } as any);

    fixture.detectChanges();

    component.regenerate('2026-01-01');
    tick();

    expect(serviceSpy.regeneratePlansForDay).not.toHaveBeenCalled();
  }));

  it('should toggle regeneratingDay state during regeneration', fakeAsync(() => {
    spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);

    const subject = new Subject<any>();
    serviceSpy.regeneratePlansForDay.and.returnValue(subject.asObservable());
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    fixture.detectChanges();

    component.regenerate('2026-01-01');
    tick();
    fixture.detectChanges();

    expect(component.regeneratingDay).toBe('2026-01-01');

    subject.next({});
    subject.complete();
    tick();
    fixture.detectChanges();

    expect(component.regeneratingDay).toBeNull();
  }));

  it('should show error alert when regeneration fails', fakeAsync(() => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    (Swal.fire as any).and.resolveTo({ isConfirmed: true } as any);

    serviceSpy.regeneratePlansForDay.and.returnValue(
      throwError(() => ({ error: { error: 'Regeneration failed' } }))
    );

    fixture.detectChanges();

    component.regenerate('2026-01-01');
    tick();
    fixture.detectChanges();

    expect(swalSpy).toHaveBeenCalled();
  }));
});
