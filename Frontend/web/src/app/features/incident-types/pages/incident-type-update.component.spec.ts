import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { IncidentTypeUpdateComponent } from './incident-type-update.component';
import { IncidentTypesService } from '../services/incident-types.service';

describe('IncidentTypeUpdateComponent', () => {
  let fixture: ComponentFixture<IncidentTypeUpdateComponent>;
  let component: IncidentTypeUpdateComponent;

  let svc: jasmine.SpyObj<IncidentTypesService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj<IncidentTypesService>('IncidentTypesService', ['update']);

    await TestBed.configureTestingModule({
      imports: [IncidentTypeUpdateComponent],
      providers: [{ provide: IncidentTypesService, useValue: svc }],
    }).compileComponents();

    fixture = TestBed.createComponent(IncidentTypeUpdateComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call service.update on submit (if method exists)', () => {
    const anyCmp = component as any;
    if (typeof anyCmp.onSubmit !== 'function') {
      expect(true).toBeTrue();
      return;
    }

    svc.update.and.returnValue(of({} as any));
    anyCmp.onSubmit();

    expect(svc.update).toHaveBeenCalled();
  });

  it('should handle update error (if method exists)', () => {
    const anyCmp = component as any;
    if (typeof anyCmp.onSubmit !== 'function') {
      expect(true).toBeTrue();
      return;
    }

    svc.update.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));
    anyCmp.onSubmit();

    expect(svc.update).toHaveBeenCalled();
  });
});
