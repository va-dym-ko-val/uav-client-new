import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatisticsFooterComponent } from './statistics-footer.component';

describe('StatisticsFooterComponent', () => {
  let component: StatisticsFooterComponent;
  let fixture: ComponentFixture<StatisticsFooterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatisticsFooterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(StatisticsFooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
