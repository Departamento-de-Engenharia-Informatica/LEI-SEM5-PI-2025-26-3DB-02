import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { EditTaskComponent } from './edit.component';
import { ComplementaryTasksService } from '../services/complementary-tasks.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

describe('EditTaskComponent', () => {
  let component: EditTaskComponent;
  let fixture: ComponentFixture<EditTaskComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTasksService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const sSpy = jasmine.createSpyObj('ComplementaryTasksService', ['listTasks', 'updateTask']);
    const rSpy = jasmine.createSpyObj('Router', ['navigate', 'getCurrentNavigation']);

    rSpy.getCurrentNavigation.and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [EditTaskComponent],
      providers: [
        { provide: ComplementaryTasksService, useValue: sSpy },
        { provide: Router, useValue: rSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EditTaskComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTasksService) as jasmine.SpyObj<ComplementaryTasksService>;
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should load the task list on ngOnInit', () => {
    const mockTasks = [{ id: 'CT-1', category: { code: 'C1', name: 'N1' } }];
    serviceSpy.listTasks.and.returnValue(of(mockTasks as any));

    component.ngOnInit();

    expect(serviceSpy.listTasks).toHaveBeenCalled();
    expect(component.taskList.length).toBe(1);
  });

  it('should format the date correctly when selecting a task', () => {
    const mockTask = { id: 'CT-1', startTime: '2025-12-27T15:30:00.000Z', category: { code: 'C1' } };
    (component as any).selectTask(mockTask);
    expect(component.task.startTime).toBe('2025-12-27T15:30');
  });

  it('should call resetEdit and loadAllTasks after successful onUpdate', fakeAsync(() => {
    component.task.id = 'CT-1';
    serviceSpy.updateTask.and.returnValue(of(component.task as any));
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));
    spyOn(component, 'resetEdit');
    spyOn(component, 'loadAllTasks');

    component.onUpdate();
    tick();
    tick();

    expect(serviceSpy.updateTask).toHaveBeenCalled();
    expect(component.resetEdit).toHaveBeenCalled();
    expect(component.loadAllTasks).toHaveBeenCalled();
  }));

  it('should clear fields when calling resetEdit', () => {
    component.task.id = 'CT-99';
    component.resetEdit();
    expect(component.task.id).toBe('');
    expect(component.task.responsibleTeam).toBe('');
  });

  it('should hide the form and show the status message if task.id is empty', () => {
    serviceSpy.listTasks.and.returnValue(of([]));

    component.task.id = '';
    fixture.detectChanges();

    const compiled = fixture.nativeElement;
    const form = compiled.querySelector('form');
    const stateMsg = compiled.querySelector('.state');

    expect(form).toBeNull();
    expect(stateMsg.textContent).toContain('Please select a task');
  });

  it('should load correct data from taskList when onTaskSelectChange is triggered', () => {
    const mockTasks = [
      { id: 'CT-101', category: { code: 'CAT01', name: 'Safety' }, responsibleTeam: 'Team1' },
      { id: 'CT-102', category: { code: 'CAT02', name: 'Maintenance' }, responsibleTeam: 'Team2' }
    ];
    component.taskList = mockTasks as any;

    component.onTaskSelectChange('CT-102');

    expect(component.task.id).toBe('CT-102');
    expect(component.task.responsibleTeam).toBe('Team2');
    expect(component.task.category.code).toBe('CAT02');
  });
});
