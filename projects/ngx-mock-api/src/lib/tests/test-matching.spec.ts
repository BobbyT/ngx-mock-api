import { HttpBackend, HttpClient, HttpResponse, provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { EnvironmentProviders, Injectable, Provider, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { MockApi, MockGet, MockHttpReq, MockHttpRequest, MockPathParam, MockQueryParam, mockApiInterceptor, provideMockApi } from '..';
import { beforeEach, describe, expect, it } from 'vitest';

class NotProvided { }

let calls = 0

@Injectable({ providedIn: 'root' })
@MockApi('/api/test-matching')
export class TestMockApiMatching {

    @MockGet('path/:id')
    getPath(@MockPathParam('id') id: string, @MockHttpReq() req: MockHttpRequest) {
        calls++
        return [id, req.path['id']]
    }

    @MockGet('query')
    getQuery(@MockQueryParam('q') q: string, @MockQueryParam('p') p: string, @MockHttpReq() req: MockHttpRequest) {
        return [q, p, req.params.get('q'), req.params.get('p')]
    }
}

@Injectable({ providedIn: 'root' })
@MockApi('/api/test-broken-dependency')
export class TestMockApiBrokenDependency {

    dependency = inject(NotProvided)

    @MockGet('')
    get() {
        return 'called'
    }
}

@Injectable()
@MockApi('/api/test-not-provided')
export class TestMockApiNotProvided {

    @MockGet('')
    get() {
        return 'called'
    }
}

@MockApi('/api/test-not-injectable')
export class TestMockApiNotInjectable {

    @MockGet('')
    get() {
        return 'called'
    }
}

const PASSED_THROUGH = 'passed through'

function setup(...providers: (Provider | EnvironmentProviders)[]) {
    TestBed.configureTestingModule({
        providers: [
            ...providers,
            { provide: HttpBackend, useValue: { handle: () => of(new HttpResponse({ body: PASSED_THROUGH })) } }
        ]
    })
}

const get = (url: string, params = {}) => firstValueFrom(TestBed.inject(HttpClient).get<any>(url, { params }))

describe('Test request matching', () => {

    beforeEach(() => setup(provideHttpClient(withInterceptors([mockApiInterceptor]))))

    it('should ignore query string and fragment when matching path params', async () => {
        expect(await get('/api/test-matching/path/1?q=1')).toEqual(['1', '1'])
        expect(await get('/api/test-matching/path/1#top')).toEqual(['1', '1'])
    })

    it('should read query params from the url and from params', async () => {
        expect(await get('/api/test-matching/query?q=a%20b', { p: '2' })).toEqual(['a b', '2', 'a b', '2'])
    })

    it('should match absolute urls', async () => {
        expect(await get('http://example.com/api/test-matching/path/1')).toEqual(['1', '1'])
        expect(await get('https://example.com:8080/api/test-matching/path/1?q=1')).toEqual(['1', '1'])
        expect(await get('//example.com/api/test-matching/path/1')).toEqual(['1', '1'])
    })

    it('should pass unknown urls through', async () => {
        expect(await get('/api/unknown')).toBe(PASSED_THROUGH)
        expect(await get('http://example.com')).toBe(PASSED_THROUGH)
        expect(await get('/redirect?to=http://example.com/api/test-matching/path/1')).toBe(PASSED_THROUGH)
    })

    it('should decode path params the same way everywhere', async () => {
        expect(await get('/api/test-matching/path/a%20b')).toEqual(['a b', 'a b'])
    })
})

describe('Test mock class creation', () => {

    beforeEach(() => setup(provideHttpClient(withInterceptors([mockApiInterceptor]))))

    it('should surface a missing dependency', async () => {
        await expect(get('/api/test-broken-dependency')).rejects.toThrow(/No provider (found )?for `?NotProvided/)
    })

    it('should surface an injectable that is not provided', async () => {
        await expect(get('/api/test-not-provided')).rejects.toThrow(/No provider (found )?for/)
    })

    it('should still call classes without @Injectable', async () => {
        expect(await get('/api/test-not-injectable')).toBe('called')
    })
})

describe('Test provideMockApi', () => {

    it('should work with a plain provideHttpClient', async () => {
        setup(provideHttpClient(), provideMockApi())
        expect(await get('/api/test-matching/path/1')).toEqual(['1', '1'])
    })

    it('should work when registered before provideHttpClient', async () => {
        setup(provideMockApi(), provideHttpClient())
        expect(await get('/api/test-matching/path/1')).toEqual(['1', '1'])
    })

    it('should call the mock once together with withInterceptorsFromDi', async () => {
        setup(provideHttpClient(withInterceptorsFromDi()), provideMockApi())
        calls = 0
        expect(await get('/api/test-matching/path/1')).toEqual(['1', '1'])
        expect(calls).toBe(1)
    })
})
