import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AcademicHome } from './academic-home.component';

describe('AcademicHome', () => {
  let component: AcademicHome;
  let fixture: ComponentFixture<AcademicHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AcademicHome],
    }).compileComponents();

    fixture = TestBed.createComponent(AcademicHome);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
