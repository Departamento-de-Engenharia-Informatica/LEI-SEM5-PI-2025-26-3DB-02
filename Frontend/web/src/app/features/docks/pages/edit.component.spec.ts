import { TestBed } from '@angular/core/testing';
import { EditDockComponent } from './edit.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

describe('EditDockComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditDockComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  it('should create the EditDockComponent', () => {
    const fixture = TestBed.createComponent(EditDockComponent);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });

  it('should have an HttpClient instance', () => {
    const httpClient = TestBed.inject(HttpTestingController);
    expect(httpClient).toBeTruthy();
  });

  it('should render component title', () => {
    const fixture = TestBed.createComponent(EditDockComponent);
    fixture.detectChanges();
    const compiled = fixture.debugElement.nativeElement;
    expect(compiled.querySelector('h2.dock__title').textContent).toContain('Edit Dock');
  });
});
