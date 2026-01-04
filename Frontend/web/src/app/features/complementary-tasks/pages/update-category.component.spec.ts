import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { of, throwError } from 'rxjs';

import { UpdateCategoryComponent } from './update-category.component';
import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

describe('UpdateCategoryComponent', () => {
  let component: UpdateCategoryComponent;
  let fixture: ComponentFixture<UpdateCategoryComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTaskCategoryService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTaskCategoryService', ['update']);

    await TestBed.configureTestingModule({
      imports: [UpdateCategoryComponent, FormsModule],
      providers: [{ provide: ComplementaryTaskCategoryService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(UpdateCategoryComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTaskCategoryService) as jasmine.SpyObj<ComplementaryTaskCategoryService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call service.update and show success alert', fakeAsync(() => {
    const mockCategory: IComplementaryTaskCategoryDTO = {
      code: 'CAT-001',
      name: 'Updated Category',
      description: 'Updated description'
    };

    component.category = { ...mockCategory };

    serviceSpy.update.and.returnValue(of(mockCategory));
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));

    component.onUpdate();
    tick();

    expect(serviceSpy.update).toHaveBeenCalledWith(mockCategory.code, mockCategory);
    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalledWith('Updated!', 'Category updated successfully.', 'success');
  }));

  it('should show an error if the service fails', fakeAsync(() => {
    const mockCategory: IComplementaryTaskCategoryDTO = {
      code: 'CAT-002',
      name: 'Fail Update',
      description: 'Fail description'
    };

    component.category = { ...mockCategory };

    serviceSpy.update.and.returnValue(
      throwError(() => ({ error: { error: 'Server Error' } }))
    );
    spyOn(Swal, 'fire');

    component.onUpdate();
    tick();

    expect(serviceSpy.update).toHaveBeenCalledWith(mockCategory.code, mockCategory);
    expect(Swal.fire).toHaveBeenCalledWith('Error', 'Server Error', 'error');
    expect(component.loading).toBeFalse();
  }));
});
