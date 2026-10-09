import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SpacesHome } from './spaces-home.component';

describe('SpacesHome', () => {
  let component: SpacesHome;
  let fixture: ComponentFixture<SpacesHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpacesHome],
    }).compileComponents();

    fixture = TestBed.createComponent(SpacesHome);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
