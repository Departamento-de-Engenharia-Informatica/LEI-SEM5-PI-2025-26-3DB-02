import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RepListComponent } from './rep-list.component';

describe('RepListComponent', () => {
  let component: RepListComponent;
  let fixture: ComponentFixture<RepListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RepListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RepListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
