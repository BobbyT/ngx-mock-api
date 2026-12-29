import { HttpEvent, HttpHandler, HttpHandlerFn, HttpInterceptor, HttpRequest, HttpResponse, withInterceptors } from '@angular/common/http';
import { Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { Observable, from, map, of, switchMap } from 'rxjs';
import { MethodPoolType, getQueryParams, getUrlPath, methodPool } from './helpers';
import { PARAMS_METADATA_KEY, ParamMetdata } from './ng-mock.decorator';
import { MockHttpRequest } from './ng-mock.http-request';

@Injectable()
export class NgxMockApiInterceptor implements HttpInterceptor {

    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        return matchReqUrlWithMockApi(req, next.handle)
    }
}

export function provideMockApi() {
    // Registered as a functional interceptor, so a plain provideHttpClient() picks it up.
    return makeEnvironmentProviders(withInterceptors([mockApiInterceptor]).ɵproviders)
}

export function mockApiInterceptor(req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> {
    return matchReqUrlWithMockApi(req, next)
}

function matchReqUrlWithMockApi(req: HttpRequest<unknown>, next: HttpHandlerFn) {

    let response: Observable<any> | undefined;

    let { foundMethod, pathParams } = matchUrlToMethod(req);

    if (foundMethod) {
        const fnParams = getTargetParams(foundMethod, req, pathParams);
        response = callTargetFn(foundMethod, fnParams)
    }

    return response ?? next(req)
}



function matchUrlToMethod(req: HttpRequest<any>) {

    let foundMethod: MethodPoolType | null = null;
    const methods = methodPool.filter(mp => mp.method === req.method)

    const urlPath = getUrlPath(req.url)
    let pathParams: any = {}

    for (const method of methods) {
        const isMatch = method.matchPath?.(urlPath)

        if (isMatch) {
            foundMethod = method
            pathParams = isMatch.params
            break;
        }
    }

    return { foundMethod, pathParams }
}

function getTargetParams(method: MethodPoolType, req: HttpRequest<any>, pathParams: Record<string, string>) {
    const fnParams: any[] = []
    const paramsMetadata: ParamMetdata[] = Reflect.getMetadata(PARAMS_METADATA_KEY, method.target.constructor, method.propertyKey)

    paramsMetadata.forEach(arg => {
        let value;
        switch (arg.paramType) {
            case 'BODY':
                value = req.body;
                break;
            case 'PATH':
                value = pathParams[arg.name]
                break;
            case 'QUERY':
                value = getQueryParams(req).get(arg.name)
                break;
            case 'REQUEST':
                value = new MockHttpRequest(req, pathParams)
                break;
        }
        value = arg.transform ? arg.transform(value) : value
        fnParams[arg.index] = value
    })

    return fnParams;
}

function callTargetFn(method: MethodPoolType, fnParams: any[]) {
    const status = method.statusCode;

    // Classes without @Injectable are called on their prototype. For all others,
    // a missing provider or a failing constructor must surface as an error.
    const isInjectable = Object.prototype.hasOwnProperty.call(method.classTarget, 'ɵprov')
    const instance: any = inject(method.classTarget, { optional: !isInjectable }) ?? method.target

    return of(true)
        .pipe(
            switchMap(
                () => {
                    const rawResult = instance[method.propertyKey](...fnParams)
                    const wrappedResult = rawResult instanceof Promise
                        ? from(rawResult)
                        : rawResult instanceof Observable
                            ? rawResult
                            : of(rawResult)
                    return wrappedResult
                }
            ),
        )
        .pipe(
            map(body => {
                return new HttpResponse({ body, status })
            })
        )

}