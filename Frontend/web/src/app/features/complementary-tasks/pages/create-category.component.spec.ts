import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { of, throwError } from 'rxjs';

import { CreateCategoryComponent } from './create-category.component';
import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

describe('CreateCategoryComponent', () => {
  let component: CreateCategoryComponent;
  let fixture: ComponentFixture<CreateCategoryComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTaskCategoryService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTaskCategoryService', ['create']);

    await TestBed.configureTestingModule({
      imports: [CreateCategoryComponent, FormsModule],
      providers: [{ provide: ComplementaryTaskCategoryService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateCategoryComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTaskCategoryService) as jasmine.SpyObj<ComplementaryTaskCategoryService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call service.create and show success alert', fakeAsync(() => {
    const mockCategory: IComplementaryTaskCategoryDTO = {
      code: 'CAT-001',
      name: 'New Category',
      description: 'Description'
    };

    component.category = { ...mockCategory };

    serviceSpy.create.and.returnValue(of(mockCategory));
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: true } as any));

    component.onCreate();
    tick();

    expect(serviceSpy.create).toHaveBeenCalledWith(mockCategory);
    expect(Swal.fire).toHaveBeenCalledWith('Created!', 'Category created successfully.', 'success');
  }));

  it('should show an error if the service fails', fakeAsync(() => {
    const mockCategory: IComplementaryTaskCategoryDTO = {
      code: 'CAT-002',
      name: 'Fail Category',
      description: 'Fail description'
    };

    component.category = { ...mockCategory };

    serviceSpy.create.and.returnValue(
      throwError(() => ({ error: { error: 'Server Error' } }))
    );
    spyOn(Swal, 'fire');

    component.onCreate();
    tick();

    expect(serviceSpy.create).toHaveBeenCalledWith(mockCategory);
    expect(Swal.fire).toHaveBeenCalledWith('Error', 'Server Error', 'error');
  }));
});
