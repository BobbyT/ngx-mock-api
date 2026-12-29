import { HttpClient, provideHttpClient } from '@angular/common/http';
import { Injectable, numberAttribute } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockApi, MockBodyParam, MockGet, MockPathParam, MockQuery, MockQueryParam, provideMockApi } from '..';
import { beforeEach, describe, expect, it } from 'vitest';

@Injectable({ providedIn: 'root' })
@MockApi('/api/test-query/:id')
export class TestMockApiQuery {

    @MockGet('search')
    get() {
        return 'get'
    }

    @MockQuery('search')
    search(
        @MockPathParam('id', numberAttribute) id: number,
        @MockQueryParam('page') page: string,
        @MockBodyParam() body: any) {
        return [id, page, body.name]
    }

    @MockQuery('accepted', 202)
    accepted() {
    }
}

describe('Test QUERY MockApi', () => {
    let httpClient: HttpClient;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideMockApi()] });
        httpClient = TestBed.inject(HttpClient);
    });

    it('should receive path params, query params and body', async () => {
        const query = httpClient.request('QUERY', '/api/test-query/5/search', {
            body: { name: 'bob' }, params: { page: 2 }, observe: 'response'
        })
        const response = await firstValueFrom(query)

        expect(response.status).toBe(200)
        expect(response.body).toEqual([5, '2', 'bob'])
    });

    it('should not be mixed up with GET on the same path', async () => {
        expect(await firstValueFrom(httpClient.get('/api/test-query/5/search'))).toBe('get')
    });

    it('should use a custom status code', async () => {
        const query = httpClient.request('QUERY', '/api/test-query/5/accepted', { observe: 'response' })
        expect((await firstValueFrom(query)).status).toBe(202)
    });
});
