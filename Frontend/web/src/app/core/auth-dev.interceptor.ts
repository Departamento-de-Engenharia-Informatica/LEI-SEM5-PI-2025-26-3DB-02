import { HttpInterceptorFn } from '@angular/common/http';

export const authDevInterceptor: HttpInterceptorFn = (req, next) => {
  const devIdentity = localStorage.getItem('apba.devIdentity') || 'admin@example.com';
  const clone = req.clone({ setHeaders: { Authorization: devIdentity } });
  return next(clone);
};
