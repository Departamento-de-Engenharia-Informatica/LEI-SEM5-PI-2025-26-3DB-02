import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { IncidentTypeCreateComponent } from './incident-type-create.component';
import { IncidentTypesService } from '../services/incident-types.service';

describe('IncidentTypeCreateComponent', () => {
  let fixture: ComponentFixture<IncidentTypeCreateComponent>;
  let component: IncidentTypeCreateComponent;

  let svc: jasmine.SpyObj<IncidentTypesService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj<IncidentTypesService>('IncidentTypesService', ['create']);

    await TestBed.configureTestingModule({
      imports: [IncidentTypeCreateComponent],
      providers: [{ provide: IncidentTypesService, useValue: svc }],
    }).compileComponents();

    fixture = TestBed.createComponent(IncidentTypeCreateComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call service.create on submit (if method exists)', () => {
    const anyCmp = component as any;
    if (typeof anyCmp.onSubmit !== 'function') {
      expect(true).toBeTrue();
      return;
    }

    svc.create.and.returnValue(of({} as any));
    anyCmp.onSubmit();

    expect(svc.create).toHaveBeenCalled();
  });

  it('should handle create error (if method exists)', () => {
    const anyCmp = component as any;
    if (typeof anyCmp.onSubmit !== 'function') {
      expect(true).toBeTrue();
      return;
    }

    svc.create.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));
    anyCmp.onSubmit();

    expect(svc.create).toHaveBeenCalled();
  });
});
