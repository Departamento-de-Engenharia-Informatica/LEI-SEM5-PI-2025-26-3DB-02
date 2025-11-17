import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { VesselTypeListComponent } from './list.component';
import { VesselTypeService } from '../services/vessel-type.service';
import { VesselTypeDto } from '../models/vessel-type.dto';

describe('VesselTypeListComponent', () => {
  let component: VesselTypeListComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselTypeService>;

  const mockVesselTypes: VesselTypeDto[] = [
    {
      id: { firstName: 'Container', lastName: 'Ship' } as any,
      description: 'Large container vessel',
      dimension: { length: 300, width: 40, height: 20 },
      maxCapacity: { capacity: 18000 }
    } as any,
    {
      id: { firstName: 'Bulk', lastName: 'Carrier' } as any,
      description: 'Bulk cargo vessel',
      dimension: { length: 250, width: 38, height: 18 },
      maxCapacity: { capacity: 12000 }
    } as any
  ];

  beforeEach(async () => {
    const spy = jasmine.createSpyObj<VesselTypeService>('VesselTypeService', [
      'getAll',
      'getById',
      'getByDescription'
    ]);

    await TestBed.configureTestingModule({
      imports: [VesselTypeListComponent],
      providers: [{ provide: VesselTypeService, useValue: spy }]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypeListComponent);
    component = fixture.componentInstance;
    svc = TestBed.inject(VesselTypeService) as jasmine.SpyObj<VesselTypeService>;

    // defaults – podem ser sobrescritos em cada teste
    svc.getAll.and.returnValue(of([]));
    svc.getById.and.returnValue(of(mockVesselTypes[0]));
    svc.getByDescription.and.returnValue(of(mockVesselTypes[1]));

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // loadAll()
  // ---------------------------------------------------------------------------

  it('should call service.getAll and populate items on loadAll()', () => {
    svc.getAll.and.returnValue(of(mockVesselTypes));

    component.loadAll();

    expect(svc.getAll).toHaveBeenCalledTimes(1);
    expect(component.loadingAll()).toBeFalse();
    expect(component.errorAll()).toBeNull();
    expect(component.items().length).toBe(2);
    expect(component.items()[0].description).toBe('Large container vessel');
  });

  it('should set errorAll if getAll fails', () => {
    svc.getAll.and.returnValue(
      throwError(() => ({ status: 500, error: { message: 'Boom' } }))
    );

    component.loadAll();

    expect(svc.getAll).toHaveBeenCalled();
    expect(component.loadingAll()).toBeFalse();
    expect(component.items().length).toBe(0);
    expect(component.errorAll()).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // fetchById()
  // ---------------------------------------------------------------------------

  it('should not call getById if idInput is empty and set errorById', () => {
    component.idInput.set('');

    component.fetchById();

    expect(svc.getById).not.toHaveBeenCalled();
    expect(component.errorById()).toBe('Please provide an ID.');
  });

  it('should call getById and set resultById when id is provided', () => {
    component.onIdInput('VT-001');
    svc.getById.and.returnValue(of(mockVesselTypes[0]));

    component.fetchById();

    expect(svc.getById).toHaveBeenCalledWith('VT-001');
    expect(component.loadingById()).toBeFalse();
    expect(component.errorById()).toBeNull();
    expect(component.resultById()).toBeTruthy();
    expect(component.resultById()!.description).toBe('Large container vessel');
  });

  it('should set errorById when getById returns 404', () => {
    component.onIdInput('VT-404');

    svc.getById.and.returnValue(
      throwError(() => ({ status: 404 }))
    );

    component.fetchById();

    expect(svc.getById).toHaveBeenCalledWith('VT-404');
    expect(component.loadingById()).toBeFalse();
    expect(component.resultById()).toBeNull();
    expect(component.errorById()).toBe('No vessel type found.');
  });

  // ---------------------------------------------------------------------------
  // fetchByDescription()
  // ---------------------------------------------------------------------------

  it('should not call getByDescription if descInput is empty and set errorByDesc', () => {
    component.descInput.set('');

    component.fetchByDescription();

    expect(svc.getByDescription).not.toHaveBeenCalled();
    expect(component.errorByDesc()).toBe('Please provide a description.');
  });

  it('should call getByDescription and set resultByDesc when description is provided', () => {
    component.onDescInput('Bulk cargo vessel');
    svc.getByDescription.and.returnValue(of(mockVesselTypes[1]));

    component.fetchByDescription();

    expect(svc.getByDescription).toHaveBeenCalledWith('Bulk cargo vessel');
    expect(component.loadingByDesc()).toBeFalse();
    expect(component.errorByDesc()).toBeNull();
    expect(component.resultByDesc()).toBeTruthy();
    expect(component.resultByDesc()!.description).toBe('Bulk cargo vessel');
  });

  it('should set errorByDesc when getByDescription returns 404', () => {
    component.onDescInput('Unknown');

    svc.getByDescription.and.returnValue(
      throwError(() => ({ status: 404 }))
    );

    component.fetchByDescription();

    expect(svc.getByDescription).toHaveBeenCalledWith('Unknown');
    expect(component.loadingByDesc()).toBeFalse();
    expect(component.resultByDesc()).toBeNull();
    expect(component.errorByDesc()).toBe('No vessel type found.');
  });

  // ---------------------------------------------------------------------------
  // input handlers
  // ---------------------------------------------------------------------------

  it('onIdInput and onDescInput should update signals', () => {
    component.onIdInput('VT-123');
    component.onDescInput('Container Ship');

    expect(component.idInput()).toBe('VT-123');
    expect(component.descInput()).toBe('Container Ship');
  });
});

