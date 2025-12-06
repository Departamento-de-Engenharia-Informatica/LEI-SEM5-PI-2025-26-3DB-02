import { TestBed } from '@angular/core/testing';
import { EditComponent } from './edit.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

describe('EditComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  it('should render and fetch user by id', () => {
    const f = TestBed.createComponent(EditComponent);
    const http = TestBed.inject(HttpTestingController);
    const comp = f.componentInstance;

    f.detectChanges();
    const reqList = http.expectOne('/api/User');
    expect(reqList.request.method).toBe('GET');
    reqList.flush([
      { id: '11111111-1111-1111-1111-111111111111', username: 'alice', email: 'a@b.c' }
    ]);
    comp.findForm.patchValue({ id: '11111111-1111-1111-1111-111111111111' });
    comp.fetchById();

    const req = http.expectOne('/api/User/11111111-1111-1111-1111-111111111111');
    expect(req.request.method).toBe('GET');
    req.flush({
      id: '11111111-1111-1111-1111-111111111111',
      email: 'a@b.c',
      username: 'alice',
      isActive: true,
      roles: ['Administrator']
    });

    f.detectChanges();
    expect(comp.user()).toBeTruthy();
    http.verify();
  });

  it('should activate and deactivate', () => {
    const f = TestBed.createComponent(EditComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();
    const reqList = http.expectOne('/api/User');
    reqList.flush([]);

    comp.findForm.patchValue({ id: 'guid-1' });

    comp.activate();
    let req = http.expectOne('/api/User/guid-1/activate');
    expect(req.request.method).toBe('PATCH');
    req.flush({ id: 'guid-1', isActive: true, roles: [] });

    comp.stateForm.patchValue({ reason: 'No access' });
    comp.deactivate();
    req = http.expectOne('/api/User/guid-1/deactivate');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ reason: 'No access' });
    req.flush({ id: 'guid-1', isActive: false, roles: [], deactivationReason: 'No access' });

    http.verify();
  });

  it('should replace roles via PUT', () => {
    const f = TestBed.createComponent(EditComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();
    const reqList = http.expectOne('/api/User');
    reqList.flush([]);

    comp.findForm.patchValue({ id: 'guid-2' });
    comp.replaceRolesForm.patchValue({ roles: ['Administrator', 'LogisticsOperator'] });

    comp.replaceRoles();

    const req = http.expectOne('/api/User/guid-2/roles');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ roles: ['Administrator', 'LogisticsOperator'] });

    req.flush({ id: 'guid-2', isActive: true, roles: ['Administrator', 'LogisticsOperator'] });
    http.verify();
  });

  it('should add and remove a role', () => {
    const f = TestBed.createComponent(EditComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();
    const reqList = http.expectOne('/api/User');
    reqList.flush([]);

    comp.findForm.patchValue({ id: 'guid-3' });

    comp.addRoleForm.patchValue({ role: 'ShippingAgentRepresentative' });
    comp.addRole();

    let req = http.expectOne('/api/User/guid-3/roles');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ role: 'ShippingAgentRepresentative' });
    req.flush({ id: 'guid-3', isActive: true, roles: ['ShippingAgentRepresentative'] });

    comp.removeRole('ShippingAgentRepresentative');
    req = http.expectOne('/api/User/guid-3/roles/ShippingAgentRepresentative');
    expect(req.request.method).toBe('DELETE');
    req.flush({ id: 'guid-3', isActive: true, roles: [] });

    http.verify();
  });
});
