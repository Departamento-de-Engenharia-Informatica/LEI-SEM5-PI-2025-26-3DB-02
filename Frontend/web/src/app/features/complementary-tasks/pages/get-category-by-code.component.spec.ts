import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { of, throwError } from 'rxjs';

import { GetCategoryByCodeComponent } from './get-category-by-code.component';
import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

describe('GetCategoryByCodeComponent', () => {
  let component: GetCategoryByCodeComponent;
  let fixture: ComponentFixture<GetCategoryByCodeComponent>;
  let serviceSpy: jasmine.SpyObj<ComplementaryTaskCategoryService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('ComplementaryTaskCategoryService', ['getByCode']);

    await TestBed.configureTestingModule({
      imports: [GetCategoryByCodeComponent, FormsModule],
      providers: [{ provide: ComplementaryTaskCategoryService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(GetCategoryByCodeComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(ComplementaryTaskCategoryService) as jasmine.SpyObj<ComplementaryTaskCategoryService>;
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should fetch category by code successfully', fakeAsync(() => {
    const mockCategory: IComplementaryTaskCategoryDTO = {
      code: 'CAT-001',
      name: 'Test Category',
      description: 'Description'
    };

    component.code = mockCategory.code;
    serviceSpy.getByCode.and.returnValue(of(mockCategory));

    component.onSearch();
    tick();

    expect(serviceSpy.getByCode).toHaveBeenCalledWith(mockCategory.code);
    expect(component.category).toEqual(mockCategory);
    expect(component.loading).toBeFalse();
  }));

  it('should show error if category not found', fakeAsync(() => {
    const code = 'INVALID';
    component.code = code;

    serviceSpy.getByCode.and.returnValue(
      throwError(() => ({ error: { error: 'Not Found' } }))
    );
    spyOn(Swal, 'fire');

    component.onSearch();
    tick();

    expect(serviceSpy.getByCode).toHaveBeenCalledWith(code);
    expect(Swal.fire).toHaveBeenCalledWith('Not Found', 'Not Found', 'error');
    expect(component.loading).toBeFalse();
  }));
});
