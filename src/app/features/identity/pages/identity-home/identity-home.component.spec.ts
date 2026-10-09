import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IdentityHome } from './identity-home.component';

describe('IdentityHome', () => {
  let component: IdentityHome;
  let fixture: ComponentFixture<IdentityHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentityHome],
    }).compileComponents();

    fixture = TestBed.createComponent(IdentityHome);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
