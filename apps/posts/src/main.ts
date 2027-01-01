import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { PostsModule } from './posts.module';

async function bootstrap() {
  const port =
    Number(process.env.POSTS_SERVICE_PORT || process.env.PORT) || 4487;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    PostsModule,
    {
      transport: Transport.TCP,
      options: {
        host: '0.0.0.0',
        port,
      },
    },
  );

  await app.listen();

  console.log(`Posts microservice is running on port ${port}`);
}

void bootstrap();
