import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UavListComponent } from './uav-list.component';

describe('UavListComponent', () => {
  let component: UavListComponent;
  let fixture: ComponentFixture<UavListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UavListComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(UavListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
