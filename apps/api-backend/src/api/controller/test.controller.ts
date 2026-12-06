import { Controller, Get, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

@Controller('test')
export class TestController {
  constructor(
    @Inject('TEST_SERVICE')
    private readonly testClient: ClientProxy,
  ) {}

  @Get()
  async test() {
    const response = await firstValueFrom(
      this.testClient.send({ cmd: 'test.ping' }, {}).pipe(timeout(5000)),
    );

    return {
      status: 'ok',
      service: 'test',
      response,
    };
  }
}