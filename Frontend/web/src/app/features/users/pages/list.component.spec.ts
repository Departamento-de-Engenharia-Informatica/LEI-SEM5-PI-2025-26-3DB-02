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
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    const req = httpMock.expectOne('/api/User');
    req.flush([]);

    expect(fixture.componentInstance).toBeTruthy();
    httpMock.verify();
  });

  it('should fetch all and render items when "Show List" is clicked', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    const initReq = httpMock.expectOne('/api/User');
    initReq.flush([
      { id: '1', username: 'alice', email: 'a@x.com', roles: [], isActive: true }
    ]);

    let items = fixture.debugElement.queryAll(By.css('.list__item'));
    expect(items.length).toBe(0);

    const showListBtn = fixture.debugElement.query(By.css('.toolbar .btn-primary'));
    showListBtn.nativeElement.click();

    const refreshReq = httpMock.expectOne('/api/User');
    expect(refreshReq.request.method).toBe('GET');

    refreshReq.flush([
      { id: '1', username: 'alice', email: 'a@x.com', roles: ['Administrator'], isActive: true },
      { id: '2', username: null,    email: 'b@x.com', roles: [],                isActive: false },
    ]);

    fixture.detectChanges();

    items = fixture.debugElement.queryAll(By.css('.list__item'));
    expect(items.length).toBe(2);

    const firstId = items[0].query(By.css('.id')).nativeElement.textContent;
    expect(firstId).toContain('1');

    httpMock.verify();
  });

  it('should fetch by id and show result', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    const initReq = httpMock.expectOne('/api/User');
    initReq.flush([]);

    const input = fixture.debugElement.query(By.css('section.card:nth-of-type(2) .input'))?.nativeElement as HTMLInputElement;
    input.value = '11111111-1111-1111-1111-111111111111';
    input.dispatchEvent(new Event('input'));

    const fetchBtn = fixture.debugElement.query(By.css('section.card:nth-of-type(2) button'));
    fetchBtn.nativeElement.click();

    const req = httpMock.expectOne('/api/User/11111111-1111-1111-1111-111111111111');
    expect(req.request.method).toBe('GET');
    req.flush({ id: '11111111-1111-1111-1111-111111111111', username: 'eva', email: 'e@x.com', roles: ['Viewer'], isActive: true });

    fixture.detectChanges();

    const result = fixture.debugElement.query(By.css('.result'));
    expect(result).toBeTruthy();
    expect(result.nativeElement.textContent).toContain('eva');

    httpMock.verify();
  });

  it('should show error state when list is visible', () => {
    const fixture = TestBed.createComponent(ListComponent);
    const httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
    httpMock.expectOne('/api/User').flush([]);
    const showListBtn = fixture.debugElement.query(By.css('.toolbar .btn-primary'));

    showListBtn.nativeElement.click();
    const req = httpMock.expectOne('/api/User');
    req.flush({ detail: 'Critical failure' }, { status: 500, statusText: 'Server Error' });

    fixture.detectChanges();
    const err = fixture.debugElement.query(By.css('.state--error'));
    expect(err).toBeTruthy();
    expect(err.nativeElement.textContent).toContain('Critical failure');

    httpMock.verify();
  });
});
