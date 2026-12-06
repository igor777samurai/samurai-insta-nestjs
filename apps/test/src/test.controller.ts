import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { TestService } from './test.service';

@Controller()
export class TestController {
  constructor(private readonly testService: TestService) {}

  @MessagePattern({ cmd: 'test.ping' })
  ping() {
    return this.testService.getHello();
  }
}