import { HttpClient, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { MockApi, MockGet, MockPathParam, MockQueryParam, provideMockApi } from '..';
import { beforeEach, describe, expect, it } from 'vitest';

@MockApi('/api/test-base')
class TestMockApiBase {

    @MockGet('inherited/:id')
    inherited(@MockPathParam('id') id: string, ..._: any[]): any {
        return ['base', id]
    }

    @MockGet('extended/:id')
    extended(@MockPathParam('id') id: string, ..._: any[]): any {
        return ['base', id, _.length]
    }
}

@MockApi('/api/test-child')
class TestMockApiChild extends TestMockApiBase {

    // no param decorators, those of the parent apply
    @MockGet('inherited/:id')
    override inherited(id: string) {
        return ['child', id]
    }

    // added to the param decorators of the parent
    @MockGet('extended/:id')
    override extended(id: string, @MockQueryParam('q') q: string) {
        return ['child', id, q]
    }
}

describe('Test inherited params', () => {
    let httpClient: HttpClient;
    const get = (url: string) => firstValueFrom(httpClient.get(url))

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideMockApi()] });
        httpClient = TestBed.inject(HttpClient);
    });

    it('should use the params of the parent class', async () => {
        expect(await get('/api/test-child/inherited/1')).toEqual(['child', '1'])
    });

    it('should add params to those of the parent class', async () => {
        expect(await get('/api/test-child/extended/1?q=a')).toEqual(['child', '1', 'a'])
    });

    it('should not change the params of the parent class', async () => {
        expect(await get('/api/test-base/inherited/1')).toEqual(['base', '1'])
        expect(await get('/api/test-base/extended/1?q=a')).toEqual(['base', '1', 0])
    });
});
