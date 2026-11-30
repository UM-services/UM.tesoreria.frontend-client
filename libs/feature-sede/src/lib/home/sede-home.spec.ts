import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { API_URL } from '@tesoreria/shared-api';
import { SedeHomeComponent } from './sede-home';

describe('SedeHomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SedeHomeComponent],
      providers: [provideRouter([]), provideHttpClient(), { provide: API_URL, useValue: '' }],
    }).compileComponents();
  });

  it('should create', async () => {
    const fixture = TestBed.createComponent(SedeHomeComponent);
    await fixture.whenStable();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
