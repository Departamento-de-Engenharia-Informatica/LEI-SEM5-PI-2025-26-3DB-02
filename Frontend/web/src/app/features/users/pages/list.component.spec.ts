import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ListComponent } from './list.component';

describe('User List (cards)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ListComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ListComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should fetch all and render items', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    // Clica no botão "Fetch all"
    fixture.detectChanges();
    fixture.debugElement.query(By.css('.btn.btn-primary'))?.nativeElement.click();

    const req = httpMock.expectOne('/api/User');
    expect(req.request.method).toBe('GET');
    req.flush([
      { id: '1', username: 'alice', email: 'a@x.com', roles: ['Administrator'], isActive: true },
      { id: '2', username: null,    email: 'b@x.com', roles: [],                isActive: false },
    ]);
    fixture.detectChanges();

    const items = fixture.debugElement.queryAll(By.css('.list__item'));
    expect(items.length).toBe(2);
    httpMock.verify();
  });

  it('should fetch by id and show result', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();

    // Introduz ID e carrega "Fetch"
    const input = fixture.debugElement.query(By.css('.row .input'))?.nativeElement as HTMLInputElement;
    input.value = '11111111-1111-1111-1111-111111111111';
    input.dispatchEvent(new Event('input'));
    fixture.debugElement.queryAll(By.css('.btn.btn-primary.btn-wide'))[0]?.nativeElement.click();

    const req = httpMock.expectOne('/api/User/11111111-1111-1111-1111-111111111111');
    expect(req.request.method).toBe('GET');
    req.flush({ id: '111...', username: 'eva', email: 'e@x.com', roles: ['Viewer'], isActive: true });
    fixture.detectChanges();

    const result = fixture.debugElement.query(By.css('.result'));
    expect(result).toBeTruthy();

    httpMock.verify();
  });

  it('should show error state', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    fixture.debugElement.query(By.css('.btn.btn-primary'))?.nativeElement.click();

    const req = httpMock.expectOne('/api/User');
    req.flush({ detail: 'No users found.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    const err = fixture.debugElement.query(By.css('.state--error'));
    expect(err).toBeTruthy();

    httpMock.verify();
  });
});
