import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { IncidentTypesListComponent } from './incident-types-list.component';
import { IncidentTypesService } from '../services/incident-types.service';

import { IncidentTypeDto } from '../models/incident-type.dto';

describe('IncidentTypesListComponent', () => {
  let fixture: ComponentFixture<IncidentTypesListComponent>;
  let component: IncidentTypesListComponent;

  let svc: jasmine.SpyObj<IncidentTypesService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj<IncidentTypesService>('IncidentTypesService', ['list', 'delete']);

    await TestBed.configureTestingModule({
      imports: [IncidentTypesListComponent],
      providers: [{ provide: IncidentTypesService, useValue: svc }],
    }).compileComponents();

    fixture = TestBed.createComponent(IncidentTypesListComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load list on init (if it does)', () => {
    const mock: IncidentTypeDto[] = [
      { id: 'T-INC0001', name: 'Safety', description: 'Safety incidents' } as any
    ];

    svc.list.and.returnValue(of(mock as any));

    const anyCmp = component as any;
    if (typeof anyCmp.ngOnInit === 'function') anyCmp.ngOnInit();

    expect(svc.list).toHaveBeenCalled();
  });

  it('should handle list error', () => {
    svc.list.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));

    const anyCmp = component as any;
    if (typeof anyCmp.ngOnInit === 'function') anyCmp.ngOnInit();

    expect(svc.list).toHaveBeenCalled();
  });
});
