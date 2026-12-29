import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideMockApi } from 'ngx-mock-api';
import { firstValueFrom } from 'rxjs';
import { AppComponent } from './app.component';
import { AppService } from './app.service';
import './mock-api';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideMockApi()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'test-app' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('test-app');
  });

  it('should receive mocked data', async () => {
    const service = TestBed.inject(AppService);

    expect(await firstValueFrom(service.getUsers('asf'))).toEqual([100, 200, 300, 'asf']);
    expect(await firstValueFrom(service.getUser(100, true))).toEqual({ id: '100', features: [1, 2, 3, 4] });
    await expect(firstValueFrom(service.getRights())).rejects.toMatchObject({ status: 404 });
  });
});
