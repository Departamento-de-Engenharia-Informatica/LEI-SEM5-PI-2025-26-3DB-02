import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';

import { StorageAreaDeleteComponent } from './delete.component';
import { StorageAreaService } from '../services/storage-area.service';
import { StorageAreaDto } from '../models/storage-area.dto';

describe('StorageAreaDeleteComponent', () => {
  let component: StorageAreaDeleteComponent;
  let svcSpy: jasmine.SpyObj<StorageAreaService>;

  const mockStorageAreas: StorageAreaDto[] = [
    {
      id: 'A1',
      type: 'Yard',
      maximumCapacity: { capacity: 100 },
      currentOccupancy: { capacity: 20 },
      location: { terminalName: 'T1', berthCode: 'B1' },
      complementaryInformation: 'Notes',
      docks: []
    },
    {
      id: 'A2',
      type: 'Warehouse',
      maximumCapacity: { capacity: 200 },
      currentOccupancy: { capacity: 50 },
      location: { terminalName: 'T2', berthCode: 'B2' },
      complementaryInformation: '',
      docks: []
    }
  ];

  beforeEach(async () => {
    svcSpy = jasmine.createSpyObj('StorageAreaService', [
      'getAll',
      'delete'
    ]);

    await TestBed.configureTestingModule({
      imports: [StorageAreaDeleteComponent, CommonModule],
      providers: [{ provide: StorageAreaService, useValue: svcSpy }]
    }).compileComponents();

    const fixture = TestBed.createComponent(StorageAreaDeleteComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    svcSpy.getAll.and.returnValue(of([]));
    component.ngOnInit();
    expect(component).toBeTruthy();
  });

  it('should load storage areas on init', () => {
    svcSpy.getAll.and.returnValue(of(mockStorageAreas));

    component.ngOnInit();

    expect(svcSpy.getAll).toHaveBeenCalled();
    expect(component.storageAreasList).toEqual(mockStorageAreas);
    expect(component.errorMessage).toBeNull();
    expect(component.isLoading).toBeFalse();
  });

  it('should handle error when loading storage areas', () => {
    svcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.storageAreasList).toEqual([]);
    expect(component.errorMessage).toBe('Failed to load storage areas.');
    expect(component.isLoading).toBeFalse();
  });

  it('should open confirmation modal when confirmDelete is called', () => {
    const area = mockStorageAreas[0];

    component.confirmDelete(area);

    expect(component.storageAreaToDelete).toBe(area);
    expect(component.showConfirm).toBeTrue();
    expect(component.successMessage).toBeNull();
  });

  it('should cancel delete modal', () => {
    component.confirmDelete(mockStorageAreas[0]);

    component.cancelDelete();

    expect(component.showConfirm).toBeFalse();
    expect(component.storageAreaToDelete).toBeNull();
  });

  it('should delete storage area on deleteConfirmed success', () => {
    svcSpy.delete.and.returnValue(of(mockStorageAreas[0]));

    component.storageAreasList = [...mockStorageAreas];

    component.confirmDelete(mockStorageAreas[0]);
    component.deleteConfirmed();

    expect(svcSpy.delete).toHaveBeenCalledWith('A1');
    expect(component.storageAreasList.length).toBe(1);
    expect(component.storageAreasList[0].id).toBe('A2');
    expect(component.successMessage).toBe('Storage area #A1 deleted successfully.');
    expect(component.showConfirm).toBeFalse();
    expect(component.storageAreaToDelete).toBeNull();
  });

  it('should handle error on deleteConfirmed failure', () => {
    svcSpy.delete.and.returnValue(throwError(() => new Error('Delete fail')));

    component.storageAreasList = [...mockStorageAreas];
    component.confirmDelete(mockStorageAreas[0]);

    component.deleteConfirmed();

    expect(svcSpy.delete).toHaveBeenCalledWith('A1');
    expect(component.errorMessage).toBe('Failed to delete storage area.');
    expect(component.showConfirm).toBeFalse();
    expect(component.storageAreaToDelete).toBeNull();
  });

  it('getLoadingState should return loading state', () => {
    component.isLoading = true;
    expect(component.getLoadingState()).toBeTrue();
  });

  it('getErrorMessage should return error message', () => {
    component.errorMessage = 'Error!';
    expect(component.getErrorMessage()).toBe('Error!');
  });

  it('getStorageAreas should return storageAreasList', () => {
    component.storageAreasList = mockStorageAreas;
    expect(component.getStorageAreas()).toEqual(mockStorageAreas);
  });
});
