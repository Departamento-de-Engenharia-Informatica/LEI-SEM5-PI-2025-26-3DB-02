import { TestBed } from '@angular/core/testing';
import { CreateComponent } from './create.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';

describe('UserCreateComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CreateComponent, ReactiveFormsModule],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
  });

  it('should create', () => {
    const f = TestBed.createComponent(CreateComponent);
    expect(f.componentInstance).toBeTruthy();
  });

  it('should validate email and post payload with roles array (direct set)', () => {
    const f = TestBed.createComponent(CreateComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();

    comp.form.setValue({
      email: 'alice@example.com',
      username: 'alice',
      roles: ['Administrator', 'LogisticsOperator'],
      deactivationReason: ''
    });

    f.detectChanges();
    const formDe = f.debugElement.query(By.css('form'));
    formDe.triggerEventHandler('ngSubmit', {});

    const req = http.expectOne('/api/User');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'alice@example.com',
      username: 'alice',
      roles: ['Administrator', 'LogisticsOperator'],
      deactivationReason: null
    });

    req.flush({
      id: 'guid-1',
      email: 'alice@example.com',
      username: 'alice',
      isActive: true,
      roles: ['Administrator', 'LogisticsOperator']
    });

    f.detectChanges();
    http.verify();
  });

  it('should build roles array via toggleRole and post it', () => {
    const f = TestBed.createComponent(CreateComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();

    comp.form.patchValue({
      email: 'bob@example.com',
      username: 'bob',
      deactivationReason: ''
    });

    comp.toggleRole('Administrator', true);
    comp.toggleRole('ShippingAgentRepresentative', true);
    comp.toggleRole('ShippingAgentRepresentative', false);

    f.detectChanges();

    f.debugElement.query(By.css('form')).triggerEventHandler('ngSubmit', {});

    const req = http.expectOne('/api/User');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'bob@example.com',
      username: 'bob',
      roles: ['Administrator'],
      deactivationReason: null
    });

    req.flush({
      id: 'guid-2',
      email: 'bob@example.com',
      username: 'bob',
      isActive: true,
      roles: ['Administrator']
    });

    http.verify();
  });

  it('should show error on backend failure', () => {
    const f = TestBed.createComponent(CreateComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();

    comp.form.setValue({
      email: 'alice@example.com',
      username: 'alice',
      roles: [],
      deactivationReason: ''
    });

    f.detectChanges();

    f.debugElement.query(By.css('form')).triggerEventHandler('ngSubmit', {});

    const req = http.expectOne('/api/User');
    expect(req.request.method).toBe('POST');

    req.flush({ detail: 'Duplicate email' }, { status: 400, statusText: 'Bad Request' });

    f.detectChanges();

    const err = f.debugElement.query(By.css('.alert-error, .state--error'));
    expect(err).toBeTruthy();

    http.verify();
  });

  it('should build roles array via toggleRole and post it', () => {
    const f = TestBed.createComponent(CreateComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();

    comp.form.patchValue({
      email: 'bob@example.com',
      username: 'bob',
      deactivationReason: ''
    });

    comp.toggleRole('Administrator', true);
    comp.toggleRole('ShippingAgentRepresentative', true);
    comp.toggleRole('ShippingAgentRepresentative', false);

    f.detectChanges();

    f.debugElement.query(By.css('form')).triggerEventHandler('ngSubmit', {});

    const req = http.expectOne('/api/User');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'bob@example.com',
      username: 'bob',
      roles: ['Administrator'],
      deactivationReason: null
    });

    req.flush({
      id: 'guid-2',
      email: 'bob@example.com',
      username: 'bob',
      isActive: true,
      roles: ['Administrator']
    });

    http.verify();
  });

  it('should show error on backend failure', () => {
    const f = TestBed.createComponent(CreateComponent);
    const comp = f.componentInstance;
    const http = TestBed.inject(HttpTestingController);

    f.detectChanges();

    comp.form.setValue({
      email: 'alice@example.com',
      username: 'alice',
      roles: [],
      deactivationReason: ''
    });

    f.detectChanges();

    f.debugElement.query(By.css('form')).triggerEventHandler('ngSubmit', {});

    const req = http.expectOne('/api/User');
    expect(req.request.method).toBe('POST');

    req.flush({ detail: 'Duplicate email' }, { status: 400, statusText: 'Bad Request' });

    f.detectChanges();

    const err = f.debugElement.query(By.css('.alert-error, .state--error'));
    expect(err).toBeTruthy();

    http.verify();
  });
});
