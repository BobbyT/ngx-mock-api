import { HttpRequest } from "@angular/common/http";
import { getQueryParams } from "./helpers";

export class MockHttpRequest {

    originalRequest: HttpRequest<any>;

    path: Record<string, string>

    get params() {
        return getQueryParams(this.originalRequest)
    }

    get body() {
        return this.originalRequest.body
    }

    get headers() {
        return this.originalRequest.headers
    }

    constructor(req: HttpRequest<any>, path: Record<string, string>) {
        this.originalRequest = req;
        this.path = path
    }
}