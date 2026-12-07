import { AuthController } from './api/controller/auth.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { TestController } from './api/controller/test.controller';
import { DatabaseController } from './api/controller/database.controller';
import { FilesController } from './api/controller/files.controller';
import { OAuthModule } from './oauth/oauth.module';
import { PostsController } from './api/controller/posts.controller';
import { JwtAuthGuard } from './api/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    OAuthModule,
    ClientsModule.register([
      {
        name: 'AUTH_SERVICE',
        transport: Transport.TCP,
        options: {
          host: (process.env.AUTH_SERVICE_HOST || '127.0.0.1').trim(),
          port: Number(process.env.AUTH_SERVICE_PORT || '4467'),
        },
      },
      {
        name: 'FILE_SERVICE',
        transport: Transport.TCP,
        options: {
          host: (process.env.FILE_SERVICE_HOST || '127.0.0.1').trim(),
          port: Number(process.env.FILE_SERVICE_PORT || '4486'),
        },
      },
      {
        name: 'POSTS_SERVICE',
        transport: Transport.TCP,
        options: {
          host: (process.env.POSTS_SERVICE_HOST || '127.0.0.1').trim(),
          port: Number(process.env.POSTS_SERVICE_PORT || '4487'),
        },
      },
    ]),
  ],
  controllers: [
    AuthController,
    FilesController,
    PostsController,
    DatabaseController,
    TestController,
  ],
  providers: [JwtAuthGuard],
})
export class ApiBackendModule {}
