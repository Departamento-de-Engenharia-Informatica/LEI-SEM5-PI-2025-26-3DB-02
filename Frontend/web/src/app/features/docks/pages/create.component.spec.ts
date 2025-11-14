import { TestBed } from '@angular/core/testing';
import { CreateDockComponent } from './create.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';

describe('UserCreateComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CreateDockComponent, ReactiveFormsModule],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
  });

  it('should create', () => {
    const f = TestBed.createComponent(CreateDockComponent);
    expect(f.componentInstance).toBeTruthy();
  });
});
