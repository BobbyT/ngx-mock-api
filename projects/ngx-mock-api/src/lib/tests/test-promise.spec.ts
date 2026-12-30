import { HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockApi, MockGet, provideMockApi } from '..';
import { describe, expect, it } from 'vitest';

// zone.js replaces the global Promise, but keeps the native one under this key
const NativePromise: PromiseConstructor = (globalThis as any)['__zone_symbol__Promise'] ?? Promise

@MockApi('/api/test-promise')
class TestMockApiPromise {

    @MockGet('native')
    native() {
        return NativePromise.resolve([1, 2])
    }
}

describe('Test promises', () => {

    it('should resolve native promises when zone.js is used', async () => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideMockApi()] });
        const httpClient = TestBed.inject(HttpClient);

        // the body of the response, as firstValueFrom would also resolve a promise
        const response = await firstValueFrom(httpClient.get('/api/test-promise/native', { observe: 'response' }))

        expect(response.body).toEqual([1, 2])
    });
});
