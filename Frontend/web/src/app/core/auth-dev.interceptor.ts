import { HttpInterceptorFn } from '@angular/common/http';

export const authDevInterceptor: HttpInterceptorFn = (req, next) => {
  // podes trocar por qualquer um dos emails/nomes que estão seedados
  const devIdentity = localStorage.getItem('apba.devIdentity') || 'admin@example.com';

  // DEV mode: o backend aceita Authorization: <email|username> (sem "Bearer ")
  const clone = req.clone({ setHeaders: { Authorization: devIdentity } });

  return next(clone);
};
