import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CreateTaskComponent } from './create.component';
import { ComplementaryTasksService } from '../services/complementary-tasks.service';
import { FormsModule, NgForm } from '@angular/forms';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

describe('CreateTaskComponent', () => {
  let component: CreateTaskComponent;
  let fixture: ComponentFixture<CreateTaskComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTasksService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTasksService', ['createTask']);

    await TestBed.configureTestingModule({
      imports: [CreateTaskComponent, FormsModule],
      providers: [{ provide: ComplementaryTasksService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTaskComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTasksService) as jasmine.SpyObj<ComplementaryTasksService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should reset the form and show success after successful onSubmit', fakeAsync(() => {
    const mockTask = {
      vveId: 'VVE-01',
      category: { code: 'CAT01' },
      responsibleTeam: 'Team A',
      startTime: '2025-12-27T10:00',
      status: 'ongoing'
    };
    component.task = { ...mockTask };

    serviceSpy.createTask.and.returnValue(of(mockTask as any));
    spyOn(component, 'resetForm');
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));

    const mockForm = { resetForm: () => {} } as NgForm;
    component.onSubmit(mockForm);

    tick();
    tick();

    expect(serviceSpy.createTask).toHaveBeenCalledWith(component.task);
    expect(component.loading).toBeFalse();
    expect(component.resetForm).toHaveBeenCalledWith(mockForm);
  }));

  it('should show an error if the service fails', fakeAsync(() => {
    serviceSpy.createTask.and.returnValue(throwError(() => ({
      error: { error: 'Schedule Conflict' }
    })));
    spyOn(Swal, 'fire');

    component.onSubmit({} as NgForm);
    tick();

    expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
      title: 'Error',
      text: 'Schedule Conflict'
    }));
    expect(component.loading).toBeFalse();
  }));

  it('should disable the submit button while loading', () => {
    component.loading = true;
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    const submitBtn = compiled.querySelector('button[type="submit"]');
    expect(submitBtn.disabled).toBeTrue();
  });

  it('should clear the local task object when resetForm is called', () => {
    component.task = {
      category: { code: 'CAT01' },
      responsibleTeam: 'SecurityTeamA',
      startTime: '2025-12-27T12:00',
      status: 'ongoing',
      vveId: 'VVE-123'
    };

    const mockForm = { resetForm: jasmine.createSpy('resetForm') } as any;
    component.resetForm(mockForm);

    expect(component.task.vveId).toBe('');
    expect(component.task.category.code).toBe('');
    expect(mockForm.resetForm).toHaveBeenCalled();
  });
});
