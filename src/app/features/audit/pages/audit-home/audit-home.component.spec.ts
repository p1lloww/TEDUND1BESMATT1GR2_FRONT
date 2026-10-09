import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditHome } from './audit-home.component';

describe('AuditHome', () => {
  let component: AuditHome;
  let fixture: ComponentFixture<AuditHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditHome],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditHome);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
