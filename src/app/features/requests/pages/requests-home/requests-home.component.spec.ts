import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RequestsHome } from './requests-home.component';

describe('RequestsHome', () => {
  let component: RequestsHome;
  let fixture: ComponentFixture<RequestsHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RequestsHome],
    }).compileComponents();

    fixture = TestBed.createComponent(RequestsHome);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
