import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { Router, ActivatedRoute, convertToParamMap } from '@angular/router';

import { VesselVisitEditComponent } from './edit.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { DockService } from '../../docks/services/dock.service';
import { VesselVisitDto } from '../models/vessel-visit.dto';
import { DockDto } from '../../docks/models/dock.dto';

describe('VesselVisitEditComponent', () => {
  let component: VesselVisitEditComponent;
  let fixture: any;
  let vesselVisitSvc: jasmine.SpyObj<VesselVisitService>;
  let dockSvc: jasmine.SpyObj<DockService>;
  let router: jasmine.SpyObj<Router>;

  // ----------------------------------------------------------
  // MOCKS TIPADOS CORRETAMENTE
  // ----------------------------------------------------------

  const mockVisit: VesselVisitDto = {
    id: 'Visit-1',
    eta: '2025-01-01T10:00:00Z',
    etd: '2025-01-02T12:00:00Z',
    status: 'InProgress',
    dockId: { entityID: 'Dock-1' },
    representativeId: '900000001',
    vesselId: 1234567,
    justification: null,
    crewInfo: null,
    manifests: null
  };

  const mockDock: DockDto = {
    id: 'Dock-1',
    name: { firstName: 'Alpha', lastName: 'Dock' },
    location: { terminalName: 'Main', berthCode: 'B1' },
    lengthM: 300,
    depthM: 12,
    maxDraftM: 10,
    availability: 'Active',
    allowedVesselTypes: [
      {
        id: { firstName: 'Panamax', lastName: 'Canal' },
        description: '',
        dimension: {
          length: 200,
          width: 50,
          height: 15
        },
        maxCapacity: { capacity: 100 },
      }
    ],
    resources: []
  };

  beforeEach(async () => {
    vesselVisitSvc = jasmine.createSpyObj('VesselVisitService', [
      'listManifestTemplates',
      'listContainerTemplates',
      'getAll',
      'getById',
      'editInProgress'
    ]);

    dockSvc = jasmine.createSpyObj('DockService', ['listAll']);
    router = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, VesselVisitEditComponent],
      providers: [
        { provide: VesselVisitService, useValue: vesselVisitSvc },
        { provide: DockService, useValue: dockSvc },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: 'Visit-1' })
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitEditComponent);
    component = fixture.componentInstance;

    // defaults dos mocks
    vesselVisitSvc.listManifestTemplates.and.returnValue(of([]));
    vesselVisitSvc.listContainerTemplates.and.returnValue(of([]));
    vesselVisitSvc.getAll.and.returnValue(of([mockVisit]));
    vesselVisitSvc.getById.and.returnValue(of(mockVisit));

    // AQUI — editInProgress devolve um VesselVisitDto
    vesselVisitSvc.editInProgress.and.returnValue(of(mockVisit));

    // AQUI — dockSvc devolve DockDto[]
    dockSvc.listAll.and.returnValue(of([mockDock]));

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load docks and visits in progress on init', () => {
    expect(dockSvc.listAll).toHaveBeenCalled();
    expect(vesselVisitSvc.getAll).toHaveBeenCalled();
    expect(component.visitsInProgress.length).toBe(1);
    expect(component.visitsInProgress[0].id).toBe('Visit-1');
  });

  it('should populate form with visit data', () => {
    expect(component.form.get('id')?.value).toBe('Visit-1');
    expect(component.form.get('dockId')?.value).toBe('Dock-1');
    expect(component.form.get('representativeId')?.value).toBe('900000001');
  });

  it('dockNameFor should format dock name', () => {
    const name = component.dockNameFor('Dock-1');
    expect(name).toContain('Alpha');
    expect(name).toContain('Dock');
    expect(name).toContain('Main');
    expect(name).toContain('B1');
  });

  it('should call editInProgress with patch when saving', () => {
    component.form.patchValue({
      etaLocal: '2025-01-01T10:30',
      etdLocal: '2025-01-02T12:30',
      captainName: ''
    });

    component.save();

    expect(vesselVisitSvc.editInProgress).toHaveBeenCalledTimes(1);

    const [idArg, patchArg] = vesselVisitSvc.editInProgress.calls.mostRecent().args;

    expect(idArg).toBe('Visit-1');
    expect(patchArg.etaUtc).toBeTruthy();
    expect(patchArg.etdUtc).toBeTruthy();
  });

  it('should not call editInProgress if no visit selected', () => {
    (component as any).selectedVisitId = '';

    component.save();

    expect(vesselVisitSvc.editInProgress).not.toHaveBeenCalled();
    expect(component.error).toBeTruthy();
  });
});

