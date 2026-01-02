// src/app/features/operation-plans/pages/missing-plans.component.spec.ts

import { ComponentFixture, TestBed } from '@angular/core/testing';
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
      providers: [{ provide: OperationsPlansService, useValue: spy }
      ]
    }).compileComponents();

    serviceSpy = TestBed.inject(OperationsPlansService) as jasmine.SpyObj<OperationsPlansService>;
    fixture = TestBed.createComponent(MissingPlansComponent);
    component = fixture.componentInstance;
  });

  it('should load missing plans on init', () => {
    serviceSpy.listMissingPlans.and.returnValue(of([
      {
        day: '2026-01-01',
        vvns: [
          {
            vvnId: 'VVN-1',
            vesselId: 'V-1',
            targetDay: '2026-01-01',
            eta: '2026-01-01T10:00:00Z',
            status: 'PENDING'
          }
        ]
      }
    ] as any));

    fixture.detectChanges();

    expect(component.missingByDay.length).toBe(1);
    expect(component.missingByDay[0].day).toBe('2026-01-01');
    expect(component.totalMissing()).toBe(1);
  });

  it('should show empty state when there are no missing plans', () => {
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    fixture.detectChanges();

    expect(component.missingByDay.length).toBe(0);
    expect(component.totalMissing()).toBe(0);
  });

  it('should show error alert when loadMissingPlans fails', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    serviceSpy.listMissingPlans.and.returnValue(
      throwError(() => ({ error: { error: 'Boom' } }))
    );

    fixture.detectChanges();

    expect(swalSpy).toHaveBeenCalled();
    const args = swalSpy.calls.mostRecent().args[0] as any;
    expect(args.icon).toBe('error');
  });

  it('should call regenerate endpoint after confirmation', async () => {
    spyOn(Swal, 'fire').and.callFake((opts: any) => {
      if (opts?.showCancelButton) return Promise.resolve({ isConfirmed: true } as any);
      return Promise.resolve({} as any);
    });

    component.selectedAlgorithm = 'daily' as any;

    serviceSpy.regeneratePlansForDay.and.returnValue(of({
      day: '2026-01-01',
      algorithm: 'daily',
      createdBy: 'ui-user@example.com',
      createdAt: '2026-01-01T10:00:00Z'
    } as any));

    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    await component.regenerate('2026-01-01');

    expect(serviceSpy.regeneratePlansForDay).toHaveBeenCalledWith({
      day: '2026-01-01',
      algorithm: 'daily'
    } as any);
  });

  it('should not call regenerate endpoint if confirmation is canceled', async () => {
    spyOn(Swal, 'fire').and.callFake((opts: any) => {
      if (opts?.showCancelButton) return Promise.resolve({ isConfirmed: false } as any);
      return Promise.resolve({} as any);
    });

    component.selectedAlgorithm = 'daily' as any;

    await component.regenerate('2026-01-01');

    expect(serviceSpy.regeneratePlansForDay).not.toHaveBeenCalled();
  });

  it('should toggle regeneratingDay state during regeneration', async () => {
    spyOn(Swal, 'fire').and.callFake((opts: any) => {
      if (opts?.showCancelButton) return Promise.resolve({ isConfirmed: true } as any);
      return Promise.resolve({} as any);
    });

    component.selectedAlgorithm = 'daily' as any;

    const subject = new Subject<any>();
    serviceSpy.regeneratePlansForDay.and.returnValue(subject.asObservable());
    serviceSpy.listMissingPlans.and.returnValue(of([] as any));

    const promise = component.regenerate('2026-01-01');

    expect(component.regeneratingDay).toBe('2026-01-01');

    subject.next({});
    subject.complete();

    await promise;

    expect(component.regeneratingDay).toBeNull();
  });

  it('should show error alert when regeneration fails', async () => {
    const swalSpy = spyOn(Swal, 'fire').and.callFake((opts: any) => {
      if (opts?.showCancelButton) return Promise.resolve({ isConfirmed: true } as any);
      return Promise.resolve({} as any);
    });

    component.selectedAlgorithm = 'daily' as any;

    serviceSpy.regeneratePlansForDay.and.returnValue(
      throwError(() => ({ error: { error: 'Regeneration failed' } }))
    );

    await component.regenerate('2026-01-01');

    expect(swalSpy).toHaveBeenCalled();

    const anyErrorCall = swalSpy.calls.allArgs().some(args => {
      const cfg = args[0] as any;
      return cfg?.icon === 'error';
    });
    expect(anyErrorCall).toBeTrue();
  });
});
