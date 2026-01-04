import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { of, throwError } from 'rxjs';

import { DeleteCategoryComponent } from './delete-category.component';
import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';

describe('DeleteCategoryComponent', () => {
  let component: DeleteCategoryComponent;
  let fixture: ComponentFixture<DeleteCategoryComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTaskCategoryService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTaskCategoryService', ['delete']);

    await TestBed.configureTestingModule({
      imports: [DeleteCategoryComponent, FormsModule],
      providers: [{ provide: ComplementaryTaskCategoryService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(DeleteCategoryComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTaskCategoryService) as jasmine.SpyObj<ComplementaryTaskCategoryService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call service.delete and show success alert when confirmed', fakeAsync(() => {
    component.code = 'CAT-001';
    serviceSpy.delete.and.returnValue(of(void 0));

    spyOn(Swal, 'fire').and.returnValues(
      Promise.resolve({ isConfirmed: true, isDenied: false, isDismissed: false } as any),
      Promise.resolve({ isConfirmed: true, isDenied: false, isDismissed: false } as any)
    );

    component.onDelete();
    tick();
    tick();

    expect(serviceSpy.delete).toHaveBeenCalledWith('CAT-001');
    expect(Swal.fire).toHaveBeenCalledWith('Deleted!', 'Category removed.', 'success');
  }));

  it('should not call delete if confirmation is canceled', fakeAsync(() => {
    component.code = 'CAT-002';
    serviceSpy.delete.and.returnValue(of(void 0));

    spyOn(Swal, 'fire').and.returnValue(
      Promise.resolve({ isConfirmed: false, isDenied: false, isDismissed: true } as any)
    );

    component.onDelete();
    tick();

    expect(serviceSpy.delete).not.toHaveBeenCalled();
  }));

  it('should show error if delete fails', fakeAsync(() => {
    component.code = 'CAT-003';
    serviceSpy.delete.and.returnValue(
      throwError(() => ({ error: { error: 'Delete failed' } }))
    );

    spyOn(Swal, 'fire').and.returnValues(
      Promise.resolve({ isConfirmed: true, isDenied: false, isDismissed: false } as any),
      Promise.resolve({ isConfirmed: true, isDenied: false, isDismissed: false } as any)
    );

    component.onDelete();
    tick();
    tick();

    expect(serviceSpy.delete).toHaveBeenCalledWith('CAT-003');
    expect(Swal.fire).toHaveBeenCalledWith('Error', 'Delete failed', 'error');
  }));
});
