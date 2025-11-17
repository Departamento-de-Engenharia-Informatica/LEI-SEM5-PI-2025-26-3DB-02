import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { VesselVisitCreateComponent } from './create.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { DockService } from '../../docks/services/dock.service';
import { VesselVisitDto, Status } from '../models/vessel-visit.dto';

describe('VesselVisitCreateComponent', () => {
  let component: VesselVisitCreateComponent;
  let fixture: any;
  let vesselVisitSvc: jasmine.SpyObj<VesselVisitService>;
  let dockSvc: jasmine.SpyObj<DockService>;

  beforeEach(async () => {
    const vesselVisitSpy = jasmine.createSpyObj('VesselVisitService', [
      'create',
      'listManifestTemplates',
      'listContainerTemplates'
    ]);

    const dockSpy = jasmine.createSpyObj('DockService', ['listAll']);

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, VesselVisitCreateComponent],
      providers: [
        { provide: VesselVisitService, useValue: vesselVisitSpy },
        { provide: DockService, useValue: dockSpy },
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitCreateComponent);
    component = fixture.componentInstance;

    vesselVisitSvc = TestBed.inject(VesselVisitService) as jasmine.SpyObj<VesselVisitService>;
    dockSvc = TestBed.inject(DockService) as jasmine.SpyObj<DockService>;

    // ---- mocks por omissão ----
    vesselVisitSvc.listManifestTemplates.and.returnValue(of([]));
    vesselVisitSvc.listContainerTemplates.and.returnValue(of([]));

    const mockCreatedVisit: VesselVisitDto = {
      id: 'Visit-TEST-001',
      eta: '2025-01-01T10:00:00Z',
      etd: '2025-01-02T12:00:00Z',
      status: 'InProgress' as Status,
      dockId: { entityID: 'Dock-FDR-1' },
      representativeId: '900000001',
      vesselId: 1234567,
      justification: null,
      crewInfo: null,
      manifests: null
    };

    vesselVisitSvc.create.and.returnValue(of(mockCreatedVisit));

    dockSvc.listAll.and.returnValue(of([
      {
        id: 'Dock-FDR-1',
        name: { firstName: 'FDR', lastName: 'Main' },
        location: { terminalName: 'FDR Terminal', berthCode: 'B1' }
      } as any
    ]));

    fixture.detectChanges(); // dispara ngOnInit
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load docks on init', () => {
    expect(dockSvc.listAll).toHaveBeenCalled();
    // Só testa isto se tiveres mesmo a propriedade `docks` no componente
    expect((component as any).docks?.length ?? 0).toBe(1);
    if ((component as any).docks?.length) {
      expect((component as any).docks[0].id).toBe('Dock-FDR-1');
    }
  });

  it('should call service.create with payload when form is valid', () => {
    // preencher campos mínimos
    component.form.patchValue({
      id: 'Visit-TEST-001',
      etaLocal: '2025-01-01T10:00',
      etdLocal: '2025-01-02T12:00',
      dockId: 'Dock-FDR-1',
      representativeId: '900000001',
      captainName: ''
    });

    // sem crew nem manifests (validação do frontend permite)
    expect(component.form.valid).toBeTrue();

    component.submit();

    expect(vesselVisitSvc.create).toHaveBeenCalledTimes(1);

    // ⚠️ payload é tipado como CreatingVesselVisitDto -> fazemos cast para any
    const payload = vesselVisitSvc.create.calls.mostRecent().args[0] as any;

    // verificar alguns campos chave
    expect(payload.id).toBe('Visit-TEST-001');
    expect(payload.assignedDockId).toBe('Dock-FDR-1');
    expect(payload.representativeId).toBe('900000001');
    expect(payload.etaUtc).toBeTruthy();
    expect(payload.etdUtc).toBeTruthy();
  });

  it('should not call create if form is invalid', () => {
    // deixar id vazio -> required
    component.form.patchValue({
      id: '',
      etaLocal: '2025-01-01T10:00',
      etdLocal: '2025-01-02T12:00',
      dockId: 'Dock-FDR-1',
      representativeId: '900000001'
    });

    expect(component.form.valid).toBeFalse();

    component.submit();

    expect(vesselVisitSvc.create).not.toHaveBeenCalled();
    expect(component.error).toBeTruthy();
  });
});

