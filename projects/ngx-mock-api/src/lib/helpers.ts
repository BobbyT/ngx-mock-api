import { HttpParams, HttpRequest } from "@angular/common/http";
import { MatchFunction } from "path-to-regexp"

export type MethodPoolType = {
    method: string,
    statusCode: number,
    rootPath?: string,
    path: string,
    target: any,
    classTarget: any,
    propertyKey: any,
    descriptor: any,
    // null until the class is registered with @MockApi
    matchPath: MatchFunction<any> | null
}

export const methodPool: MethodPoolType[] = []

/** The path of a request url, without origin, query string and fragment. */
export function getUrlPath(url: string): string {
    return url
        .replace(/[?#].*$/, '')
        .replace(/^(?:[a-z][a-z\d+.-]*:)?\/\/[^/]+/i, '') || '/'
}

/** Params passed through `params`, followed by those written directly in the url. */
export function getQueryParams(req: HttpRequest<any>): HttpParams {
    const query = req.url.replace(/#.*$/, '').split('?').slice(1).join('?')
    const urlParams = new HttpParams({ fromString: query })

    return urlParams.keys().reduce(
        (params, key) => urlParams.getAll(key)!.reduce((p, value) => p.append(key, value), params),
        req.params
    )
}
