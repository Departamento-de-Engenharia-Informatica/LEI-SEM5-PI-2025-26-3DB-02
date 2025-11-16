import { TestBed } from '@angular/core/testing';
import { EditDockComponent } from './edit.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';

describe('EditComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditDockComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });
});
