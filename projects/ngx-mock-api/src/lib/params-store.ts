import type { ParamMetdata } from "./ng-mock.decorator"

const paramsStore = new WeakMap<object, Map<PropertyKey, ParamMetdata[]>>()

/** The params of a method. If the class has none, those of the closest parent class. */
export function getMethodParams(classTarget: object, propertyKey: PropertyKey): ParamMetdata[] {
    for (let target = classTarget; target; target = Object.getPrototypeOf(target)) {
        const params = paramsStore.get(target)?.get(propertyKey)
        if (params) return params
    }
    return []
}

export function addMethodParam(classTarget: object, propertyKey: PropertyKey, param: ParamMetdata) {
    const methods = paramsStore.get(classTarget) ?? new Map<PropertyKey, ParamMetdata[]>()
    methods.set(propertyKey, [...getMethodParams(classTarget, propertyKey), param])
    paramsStore.set(classTarget, methods)
}
