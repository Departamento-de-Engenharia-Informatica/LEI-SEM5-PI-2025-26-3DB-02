import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RepListComponent } from './rep-list.component';
import {OrgListComponent} from './org-list.component';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {RouterTestingModule} from '@angular/router/testing';

describe('RepListComponent', () => {
  let component: RepListComponent;
  let fixture: ComponentFixture<RepListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RepListComponent,
        HttpClientTestingModule,
        RouterTestingModule
      ]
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
