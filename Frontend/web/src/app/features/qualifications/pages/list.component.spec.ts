import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ListComponent } from './list.component';
import { QualificationService } from '../services/qualification.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('Qualification ListComponent', () => {
  let component: ListComponent;
  let fixture: ComponentFixture<ListComponent>;

  const mockService = {
    listAll: jasmine.createSpy('listAll').and.returnValue(of([
      { id: 'Q-FST-AID1', description: 'First Aid Level 1' },
      { id: 'Q-TRK-DRV', description: 'Truck Driver' }
    ])),
    getById: jasmine.createSpy('getById').and.returnValue(of(
      { id: 'Q-TRK-DRV', description: 'Truck Driver' }
    )),
    getByDescription: jasmine.createSpy('getByDescription').and.returnValue(of(
      { id: 'Q-FST-AID1', description: 'First Aid Level 1' }
    ))
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ListComponent,
        HttpClientTestingModule,
        RouterTestingModule
      ],
      providers: [{ provide: QualificationService, useValue: mockService }]
    }).compileComponents();

    fixture = TestBed.createComponent(ListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();                        // ngOnInit -> loadAll()
  });

  afterEach(() => {
    // limpa contadores entre testes
    mockService.listAll.calls.reset();
    mockService.getById.calls.reset();
    mockService.getByDescription.calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should NOT auto-load on init', () => {
    expect(mockService.listAll).not.toHaveBeenCalled();
    expect(component.items().length).toBe(0);
  });

  it('should load all qualifications when loadAll() is called', () => {
    component.loadAll();
    fixture.detectChanges();

    expect(mockService.listAll).toHaveBeenCalledTimes(1);
    expect(component.items().length).toBe(2);
    expect(component.items()[0].id).toBe('Q-FST-AID1');
  });

  it('should fetch a qualification by id', () => {
    component.idInput.set('Q-TRK-DRV');
    component.fetchById();
    fixture.detectChanges();

    expect(mockService.getById).toHaveBeenCalledWith('Q-TRK-DRV');
    expect(component.resultById()).toEqual({
      id: 'Q-TRK-DRV',
      description: 'Truck Driver'
    });
  });

  it('should fetch a qualification by description', () => {
    component.descInput.set('First Aid Level 1');
    component.fetchByDescription();
    fixture.detectChanges();

    expect(mockService.getByDescription).toHaveBeenCalledWith('First Aid Level 1');
    expect(component.resultByDesc()).toEqual({
      id: 'Q-FST-AID1',
      description: 'First Aid Level 1'
    });
  });

  it('should show placeholder state before any list fetch', () => {
    // antes de chamar loadAll(), a lista está vazia
    expect(component.items().length).toBe(0);

    // opcional: verificar texto no DOM (se mantiveste a mensagem)
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent || '').toContain('Click "Fetch all" to load qualifications');
  });
});
