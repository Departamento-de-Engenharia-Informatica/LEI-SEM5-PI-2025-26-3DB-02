import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '@auth0/auth0-angular';

import { VesselVisitApproveComponent } from './approve.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { DockService } from '../../docks/services/dock.service';
import { DockDto } from '../../docks/models/dock.dto';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitApproveComponent', () => {
  let component: VesselVisitApproveComponent;
  let fixture: any;
  let vesselVisitSvc: jasmine.SpyObj<VesselVisitService>;
  let dockSvc: jasmine.SpyObj<DockService>;

  const mockVisit: VesselVisitDto = {
    id: 'Visit-NEO-001',
    eta: '2025-12-20T08:00:00Z',
    etd: '2025-12-21T08:00:00Z',
    status: 'Submitted',
    dockId: { entityID: 'Dock-FDR-1' },
    representativeId: '900000001',
    vesselId: 1122336,
    justification: null,
    crewInfo: null,
    manifests: []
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
    const vesselVisitSpy = jasmine.createSpyObj('VesselVisitService', [
      'getAll',
      'getById',
      'approve'
    ]);

    const dockSpy = jasmine.createSpyObj('DockService', ['listAll']);

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitApproveComponent],
      providers: [
        { provide: VesselVisitService, useValue: vesselVisitSpy },
        { provide: DockService, useValue: dockSpy },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        {
          provide: AuthService,                      // <- mock AuthService
          useValue: {
            user$: of({ email: 'officer@test.com' })
          }
        }
      ]
    }).compileComponents();

    vesselVisitSvc = TestBed.inject(
      VesselVisitService
    ) as jasmine.SpyObj<VesselVisitService>;
    dockSvc = TestBed.inject(DockService) as jasmine.SpyObj<DockService>;

    vesselVisitSvc.getAll.and.returnValue(of([mockVisit]));
    vesselVisitSvc.getById.and.returnValue(of(mockVisit));
    vesselVisitSvc.approve.and.returnValue(of(mockVisit));

    dockSvc.listAll.and.returnValue(of([mockDock]));

    fixture = TestBed.createComponent(VesselVisitApproveComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load submitted visits and docks on init', () => {
    expect(vesselVisitSvc.getAll).toHaveBeenCalled();
    expect(dockSvc.listAll).toHaveBeenCalled();

    expect(component.visitsSubmitted().length).toBe(1);
    expect(component.docks().length).toBe(1);
  });

  it('should call approve with id, dock and officerId', () => {
    // selecionar visita e dock
    component.onSelectVisit('Visit-NEO-001');
    component.onSelectDock('Dock-FDR-1');

    // forçar state para evitar problemas de timing
    (component as any).visit.set(mockVisit);

    component.approve();

    expect(vesselVisitSvc.approve).toHaveBeenCalledTimes(1);
    const [id, dockId, officerId] = vesselVisitSvc.approve.calls.mostRecent().args;

    expect(id).toBe('Visit-NEO-001');
    expect(dockId).toBe('Dock-FDR-1');
    expect(officerId).toBe('officer@test.com'); // vindo do AuthService mockado
  });
});

