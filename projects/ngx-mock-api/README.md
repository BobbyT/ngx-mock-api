# NgxMockApi

Mock your backend inside an Angular app with decorators. Matching `HttpClient` requests are answered by your mock classes, all others go to the real backend.

## Install

```bash
npm install ngx-mock-api
```

## Requirements

- Angular 18, 19, 20, 21 or 22
- RxJS 7.4 or later (7.x)
- `experimentalDecorators` enabled in your app's `tsconfig.json`, because the library uses parameter decorators such as `@MockPathParam`:

```JSON
{
  "compilerOptions": {
    "experimentalDecorators": true
  }
}
```

## Decorators

- `@MockApi(path: string)`
- `@MockGet(path: string, status: number)`
- `@MockPost(path: string, status: number)`
- `@MockPut(path: string, status: number)`
- `@MockPatch(path: string, status: number)`
- `@MockDelete(path: string, status: number)`
- `@MockQuery(path: string, status: number)`, for the HTTP method `QUERY`. For query string params use `@MockQueryParam`
- `@MockPathParam(name: string, transform?: (v: any) => any)`
- `@MockQueryParam(name: string, options?: MockParamOptions)`
- `@MockBodyParam()`
- `@MockHttpReq()` 


## Import Providers
`src/app/app.config.ts`
```TS
import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideMockApi } from 'ngx-mock-api';
import { routes } from './app.routes';
import './mock-api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideMockApi(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes)],
};
```

The `./mock-api` import registers your mock classes. Without it, no request is mocked.

To control the order of your interceptors, use `mockApiInterceptor` instead of `provideMockApi()`:
```TS
provideHttpClient(withInterceptors([authInterceptor, mockApiInterceptor]))
```

## Use Mocks Only in Development
The setup above also mocks requests in production. To keep the mocks and this library out of your production build, put them in a file that is replaced there.

`src/app/mock-providers.ts`
```TS
import { EnvironmentProviders } from '@angular/core';
import { provideMockApi } from 'ngx-mock-api';
import './mock-api';

export const mockProviders: EnvironmentProviders[] = [provideMockApi()];
```

`src/app/mock-providers.prod.ts`
```TS
import { EnvironmentProviders } from '@angular/core';

export const mockProviders: EnvironmentProviders[] = [];
```

In `app.config.ts`, remove the `./mock-api` and `ngx-mock-api` imports and use `...mockProviders` in place of `provideMockApi()`:
```TS
import { mockProviders } from './mock-providers';

providers: [
    provideHttpClient(),
    ...mockProviders,
]
```

Then replace the file in the `production` configuration of the `build` target in `angular.json`:
```JSON
"configurations": {
  "production": {
    "fileReplacements": [
      {
        "replace": "src/app/mock-providers.ts",
        "with": "src/app/mock-providers.prod.ts"
      }
    ]
  }
}
```

## Url Matching
- Only the path of a request is matched. The origin is ignored, so `@MockApi('/api/users')` also handles `https://example.com/api/users`.
- Query params can be passed with `params` or written in the url.
- Path params are url-decoded.
- Classes with `@Injectable` must be provided, injection errors are passed to the caller. Classes without `@Injectable` are called without an instance, so they can't use fields.

## Define Mock Api
`src/app/mock-api.ts`
```TS
import { HttpClient, HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, inject, numberAttribute } from '@angular/core';
import { MockApi, MockGet, MockHttpReq, MockHttpRequest, MockPathParam } from 'ngx-mock-api';
import { firstValueFrom } from 'rxjs';

// injected instance call
@MockApi('/api/users')
@Injectable({ providedIn: 'root' })
export class MockUserBackendApi {

    httpClient = inject(HttpClient)

    @MockGet('')
    getAll(@MockHttpReq() req: MockHttpRequest) {
        const filter = req.params.get('filter')
        return [100, 200, 300, filter]
    }

    @MockGet(':id')
    async getUserById(@MockHttpReq() req: MockHttpRequest) {
        const id = req.path['id'];
        const features = await firstValueFrom(this.httpClient.get(`/api/features/${id}`))

        return {
            id,
            features
        }
    }

}

// injected instance call
@Injectable({ providedIn: 'root' })
@MockApi('/api/features')
export class MockFeatureBackendApi {

    @MockGet(':uid')
    getFeaturesForUser(@MockPathParam('uid', numberAttribute) uid: number) {
        return [1, 2, 3, 4]
    }

    @MockGet(':uid/details')
    getFeaturesForUserDetails(@MockPathParam('uid', numberAttribute) uid: number) {
        return ["details"]
    }
}

// Static function Call
@MockApi('/api/rights')
export class MockRightsApi {

    @MockGet('', 204)
    getRights() {
        throw new HttpErrorResponse({ status: HttpStatusCode.NotFound, statusText: 'Not Found' })
    }

}

```

## "Not ESM" Build Warnings
`ng build` warns that `path-to-regexp` and `reflect-metadata` are not ESM. The warnings are harmless. To hide them, add both packages to the `build` options in `angular.json`:
```JSON
"options": {
  "allowedCommonJsDependencies": [
    "path-to-regexp",
    "reflect-metadata"
  ]
}
```
