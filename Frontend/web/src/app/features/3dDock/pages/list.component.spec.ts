import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VesselTypeListComponent } from './list.component';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('ListComponent', () => {
  let component: VesselTypeListComponent;
  let fixture: ComponentFixture<VesselTypeListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        VesselTypeListComponent,
        HttpClientTestingModule,
        RouterTestingModule
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VesselTypeListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
