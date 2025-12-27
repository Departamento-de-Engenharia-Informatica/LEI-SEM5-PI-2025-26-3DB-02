import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ComplementaryTasksListComponent } from './list.component';
import { ComplementaryTasksService } from '../services/complementary-tasks.service';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

describe('ComplementaryTasksListComponent', () => {
  let component: ComplementaryTasksListComponent;
  let fixture: ComponentFixture<ComplementaryTasksListComponent>;
  let tasksServiceSpy: jasmine.SpyObj<ComplementaryTasksService>;

  const mockTasks = [
    {
      id: 'CT-1',
      category: { code: 'CAT01', name: 'Safety' },
      responsibleTeam: 'Team A',
      startTime: '2025-12-27T10:00:00Z',
      status: 'ongoing',
      impactsOperations: true,
      vveId: 'VVE-01',
      vesselName: 'Ever Summit'
    }
  ];

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTasksService', ['listTasks']);

    await TestBed.configureTestingModule({
      imports: [
        ComplementaryTasksListComponent,
        HttpClientTestingModule,
        FormsModule
      ],
      providers: [
        { provide: ComplementaryTasksService, useValue: spy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ComplementaryTasksListComponent);
    component = fixture.componentInstance;
    tasksServiceSpy = TestBed.inject(ComplementaryTasksService) as jasmine.SpyObj<ComplementaryTasksService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should not show the table or results on init (submitted = false)', () => {
    expect(component.submitted).toBeFalse();
    expect(component.tasks.length).toBe(0);
  });

  it('should load tasks and set submitted to true when onSearch is called', () => {
    tasksServiceSpy.listTasks.and.returnValue(of(mockTasks));

    component.onSearch();

    expect(component.submitted).toBeTrue();
    expect(tasksServiceSpy.listTasks).toHaveBeenCalledWith(component.filters);
    expect(component.tasks).toEqual(mockTasks);
    expect(component.loading).toBeFalse();
  });

  it('should handle error and show Swal alert when service fails', fakeAsync(() => {
    const errorResponse = { error: { error: 'API Error' } };
    tasksServiceSpy.listTasks.and.returnValue(throwError(() => errorResponse));
    spyOn(Swal, 'fire').and.callThrough();

    component.onSearch();
    tick();

    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
      title: 'Error',
      text: 'API Error',
      icon: 'error'
    }));
  }));

  it('should return correct status classes', () => {
    expect(component.getStatusClass('ongoing')).toBe('badge-status started');
    expect(component.getStatusClass('COMPLETED')).toBe('badge-status completed');
    expect(component.getStatusClass('canceled')).toBe('badge-status delayed');
    expect(component.getStatusClass('unknown')).toBe('badge-status scheduled');
  });

  it('should reset filters and hide results when resetFilters is called', () => {
    component.filters = { vveId: 'test', status: 'ongoing', vesselName: 'Ship' };
    component.submitted = true;
    tasksServiceSpy.listTasks.and.returnValue(of([]));

    component.resetFilters();

    expect(component.filters.vveId).toBe('');
    expect(component.submitted).toBeFalse();
    expect(tasksServiceSpy.listTasks).toHaveBeenCalled();
  });
});
