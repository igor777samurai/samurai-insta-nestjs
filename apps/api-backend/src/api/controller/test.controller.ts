import { Controller, Get } from '@nestjs/common';

@Controller('test')
export class TestController {
  @Get()
  test() {
    console.log('[TEST] api-backend work!!!');

    return {
      status: 'new',
      message: 'API Backend is working!',
    };
  }
}