import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DockService } from '../services/dock.service';
import { of, throwError } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { DockDto } from '../models/dock.dto';
import { DockListComponent } from './list.component';
import { HttpErrorResponse } from '@angular/common/http';

const MOCK_DOCKS: DockDto[] = [
  {
    id: 'Dock-PMX-1',
    name: { firstName: 'PanamaxDock', lastName: 'Canal-B' },
    location: { terminalName: 'PortA', berthCode: 'B02' },
    availability: 'Active',
    unavailability: undefined,
    allowedVesselTypes: [
      {
        id: { firstName: 'Panamax', lastName: 'Canal' },
        description: 'Vessel Type A',
        dimension: { length: 250, width: 32, height: 12 },
        maxCapacity: { capacity: 6000 }
      }
    ],
    lengthM: 400,
    depthM: 15,
    maxDraftM: 14.5,
    resources: []
  },
  {
    id: 'Dock-Afr-2',
    name: { firstName: 'AframaxDock', lastName: 'South' },
    location: { terminalName: 'PortB', berthCode: 'B05' },
    availability: 'Unavailable',
    unavailability: {
      start: '2025-01-01T10:00:00Z',
      end: '2025-01-15T18:00:00Z',
      reason: 'Routine dredging operations',
      kind: 'Maintenance'
    },
    allowedVesselTypes: [
      {
        id: { firstName: 'Aframax', lastName: 'Tanker' },
        description: 'Vessel Type B',
        dimension: { length: 240, width: 44, height: 18 },
        maxCapacity: { capacity: 5000 }
      }
    ],
    lengthM: 350,
    depthM: 18,
    maxDraftM: 17,
    resources: []
  }
];

describe('DockListComponent', () => {
  let component: DockListComponent;
  let fixture: ComponentFixture<DockListComponent>;
  let dockService: DockService;

  beforeEach(async () => {
    const dockServiceSpy = jasmine.createSpyObj('DockService', [
      'listAll',
      'getByName',
      'getByVesselType',
      'getByLocation',
      'getById',
    ]);

    await TestBed.configureTestingModule({
      imports: [FormsModule, HttpClientTestingModule, DockListComponent],
      providers: [
        { provide: DockService, useValue: dockServiceSpy }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(DockListComponent);
    component = fixture.componentInstance;
    dockService = TestBed.inject(DockService) as jasmine.SpyObj<DockService>;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call loadAll and display docks on fetch all', () => {
    const docksMock = MOCK_DOCKS;

    (dockService as jasmine.SpyObj<DockService>).listAll.and.returnValue(of(docksMock));

    const fetchButton = fixture.debugElement.query(By.css('.card:nth-child(1) .btn-primary'));
    fetchButton.triggerEventHandler('click', null);

    fixture.detectChanges();

    const dockItems = fixture.debugElement.queryAll(By.css('.card:nth-child(1) .list__item'));
    expect(dockItems.length).toBe(2);

    const firstDockName = dockItems[0].nativeElement.querySelector('.name').textContent;
    expect(firstDockName).toContain('PanamaxDock Canal-B');
  });

  it('should display error message when service fails (loadAll)', () => {
    const errorResponse = new HttpErrorResponse({
      error: { message: 'Failed to fetch docks.' },
      status: 500
    });
    (dockService as jasmine.SpyObj<DockService>).listAll.and.returnValue(throwError(() => errorResponse));

    const fetchButton = fixture.debugElement.query(By.css('.card:nth-child(1) .btn-primary'));
    fetchButton.triggerEventHandler('click', null);

    fixture.detectChanges();

    const errorContainer = fixture.debugElement.query(By.css('.card:nth-child(1) .state--error')).nativeElement;
    expect(component.errorAll()).toBe('Failed to fetch docks.');
    expect(errorContainer.textContent).toContain('Failed to fetch docks.');
  });

  it('should display error and skip service call if name input is empty', () => {
    component.nameInput.set('');
    component.fetchByName();

    expect((dockService as jasmine.SpyObj<DockService>).getByName).not.toHaveBeenCalled();
    expect(component.errorByName()).toBe('Provide a dock name.');
    expect(component.loadingByName()).toBeFalse();
  });

  it('should fetch dock by name successfully', () => {
    (dockService as jasmine.SpyObj<DockService>).getByName.and.returnValue(of([MOCK_DOCKS[0]]));
    const searchName = 'PanamaxDock';

    component.nameInput.set(searchName);
    component.fetchByName();

    expect((dockService as jasmine.SpyObj<DockService>).getByName).toHaveBeenCalledWith(searchName);
    expect(component.searchResultsByName().length).toBe(1);
    expect(component.searchResultsByName()[0].id).toBe('Dock-PMX-1');
    expect(component.loadingByName()).toBeFalse();
    expect(component.errorByName()).toBeNull();
  });

  it('should handle error during fetchByName', () => {
    const errorResponse = new HttpErrorResponse({ error: { detail: 'Name not found' } });
    (dockService as jasmine.SpyObj<DockService>).getByName.and.returnValue(throwError(() => errorResponse));

    component.nameInput.set('Unknown');
    component.fetchByName();

    expect(component.errorByName()).toBe('Name not found');
    expect(component.loadingByName()).toBeFalse();
    expect(component.searchResultsByName().length).toBe(0);
  });

  it('should display error and skip service call if vessel type input is empty', () => {
    component.vesselTypeInput.set('');
    component.fetchByVesselType();

    expect((dockService as jasmine.SpyObj<DockService>).getByVesselType).not.toHaveBeenCalled();
    expect(component.errorByVesselType()).toBe('Provide a vessel type.');
  });

  it('should fetch docks by vessel type successfully', () => {
    (dockService as jasmine.SpyObj<DockService>).getByVesselType.and.returnValue(of([MOCK_DOCKS[1]]));
    const vesselType = 'Aframax';

    component.vesselTypeInput.set(vesselType);
    component.fetchByVesselType();

    expect((dockService as jasmine.SpyObj<DockService>).getByVesselType).toHaveBeenCalledWith(vesselType);
    expect(component.searchResultsByVesselType().length).toBe(1);
  });

  it('should display error and skip service call if terminal is missing', () => {
    component.terminalInput.set('');
    component.berthInput.set('B02');
    component.fetchByLocation();

    expect((dockService as jasmine.SpyObj<DockService>).getByLocation).not.toHaveBeenCalled();
    expect(component.errorByLocation()).toBe('Provide both terminal and berth.');
  });

  it('should fetch dock by location successfully', () => {
    (dockService as jasmine.SpyObj<DockService>).getByLocation.and.returnValue(of([MOCK_DOCKS[0]]));
    const terminal = 'PortA';
    const berth = 'B02';

    component.terminalInput.set(terminal);
    component.berthInput.set(berth);
    component.fetchByLocation();

    expect((dockService as jasmine.SpyObj<DockService>).getByLocation).toHaveBeenCalledWith(terminal, berth);
    expect(component.searchResultsByLocation().length).toBe(1);
    expect(component.searchResultsByLocation()[0].id).toBe('Dock-PMX-1');
  });

  it('should display error and skip service call if ID input is empty', () => {
    component.idInput.set('');
    component.fetchById();

    expect((dockService as jasmine.SpyObj<DockService>).getById).not.toHaveBeenCalled();
    expect(component.errorById()).toBe('Provide a dock ID.');
  });

  it('should fetch single dock by ID successfully and wrap result in array', () => {
    const singleDock = MOCK_DOCKS[0];
    (dockService as jasmine.SpyObj<DockService>).getById.and.returnValue(of(singleDock));
    const dockId = 'Dock-PMX-1';

    component.idInput.set(dockId);
    component.fetchById();

    expect((dockService as jasmine.SpyObj<DockService>).getById).toHaveBeenCalledWith(dockId);
    expect(component.searchResultsById().length).toBe(1);
    expect(component.searchResultsById()[0].id).toBe(dockId);
  });
});
