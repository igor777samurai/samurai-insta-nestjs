import { Catch, RpcExceptionFilter } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';
import { DomainException } from '../../domain/exception/domain.exception';

@Catch(DomainException)
export class DomainToRpcExceptionFilter implements RpcExceptionFilter<DomainException> {
  catch(exception: DomainException): Observable<never> {
    return throwError(
      () =>
        new RpcException({
          statusCode: exception.statusCode,
          message: exception.message,
        }),
    );
  }
}
