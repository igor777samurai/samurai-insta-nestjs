import { NestFactory } from '@nestjs/core';
import { TestModule } from './test.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    TestModule,
    {
      transport: Transport.TCP,
      options: {
        host: '0.0.0.0',
        port: Number(process.env.TEST_SERVICE_PORT) || 4490,
      },
    },
  );

  await app.listen();

  console.log(
    `TEST microservice is running on port ${process.env.TEST_SERVICE_PORT || 4490}`,
  );
}

void bootstrap();
