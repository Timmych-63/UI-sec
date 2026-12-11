export function loopbackHost(host:string|null){return !!host&&/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(host);}
export function localJson(request:Request){const host=request.headers.get('host');return loopbackHost(host)&&request.headers.get('origin')===`http://${host}`&&request.headers.get('content-type')?.startsWith('application/json');}
