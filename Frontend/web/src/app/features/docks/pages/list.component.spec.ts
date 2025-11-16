import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DockService } from '../services/dock.service';
import { of, throwError } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { DockDto } from '../models/dock.dto';
import {DockListComponent} from './list.component';

describe('DocksComponent', () => {
  let component: DockListComponent;
  let fixture: ComponentFixture<DockListComponent>;
  let dockService: DockService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsModule, HttpClientTestingModule],
      providers: [DockService]
    })
      .compileComponents();

    fixture = TestBed.createComponent(DockListComponent);
    component = fixture.componentInstance;
    dockService = TestBed.inject(DockService);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should call loadAll and display docks on fetch all', () => {
    const docksMock: DockDto[] = [
      {
        id: 'Dock-PMX-1',
        name: { firstName: 'PanamaxDock', lastName: 'Canal-B' },
        location: { terminalName: 'PortA', berthCode: 'B02' },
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
        lengthM: 0,
        depthM: 0,
        maxDraftM: 0,
        resources: []
      },
      {
        id: 'Dock-PMX-2',
        name: { firstName: 'PanamaxDock', lastName: 'Canal-B' },
        location: { terminalName: 'PortA', berthCode: 'B02' },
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
        lengthM: 43,
        depthM: 21,
        maxDraftM: 12,
        resources: []
      }
    ];

    spyOn(dockService, 'listAll').and.returnValue(of(docksMock));

    fixture.detectChanges();

    const fetchButton = fixture.debugElement.query(By.css('.btn-primary'));
    fetchButton.triggerEventHandler('click', null);

    fixture.detectChanges();

    const dockItems = fixture.debugElement.queryAll(By.css('.list__item'));
    expect(dockItems.length).toBe(2);

    const firstDockName = dockItems[0].nativeElement.querySelector('.name').textContent;
    expect(firstDockName).toContain('PanamaxDock Canal-B');

    const firstDockTerminal = dockItems[0].nativeElement.querySelector('.terminal').textContent;
    expect(firstDockTerminal).toContain('PortA');

    const firstDockBerth = dockItems[0].nativeElement.querySelector('.berth').textContent;
    expect(firstDockBerth).toContain('B02');
  });

  it('should display error message when service fails', () => {
    spyOn(dockService, 'listAll').and.returnValue(throwError(() => new Error('Failed to fetch docks.')));

    fixture.detectChanges();

    const fetchButton = fixture.debugElement.query(By.css('.btn-primary'));
    fetchButton.triggerEventHandler('click', null);

    fixture.detectChanges();

    const errorMessage = fixture.debugElement.query(By.css('.state--error')).nativeElement;
    expect(errorMessage).toBeTruthy();
    expect(errorMessage.textContent).toBe('Failed to fetch docks.');
  });
});
