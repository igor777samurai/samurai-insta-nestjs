  import { NestFactory } from '@nestjs/core';
  import { ValidationPipe } from '@nestjs/common';
  import { ApiBackendModule } from './api-backend.module';
  import { setupSwagger } from './config/swagger.config';
  import cookieParser from 'cookie-parser';

  async function bootstrap() {
    const app = await NestFactory.create(ApiBackendModule);

    // redis test connection
    const redis = app.get('REDIS_CLIENT');
    await redis.connect();
    const pong = await redis.ping();
    console.log('[REDIS] Connection test:', pong);

    const allowedOrigins = (process.env.CORS_ORIGINS || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

    app.enableCors({
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });

    app.getHttpAdapter().getInstance().set('trust proxy', 1);

    app.use(cookieParser());

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    app.setGlobalPrefix('api/v1');
    setupSwagger(app);

    const port = Number(process.env.PORT) || 3333;
    await app.listen(port, '0.0.0.0');

    console.log(`API Backend is running on PORT: ${port}`);
    console.log(`SERVICE: ${process.env.SERVICE}`);
    console.log(`TEST_ENV: ${process.env.TEST_ENV}`);
    console.log(`AUTH_SERVICE_HOST: ${process.env.AUTH_SERVICE_HOST}`);
    console.log(`AUTH_SERVICE_PORT: ${process.env.AUTH_SERVICE_PORT}`);
    console.log(`FILE_SERVICE_PORT: ${process.env.FILE_SERVICE_HOST}`);
    console.log(`FILE_SERVICE_PORT: ${process.env.FILE_SERVICE_PORT}`);

    // REDIS
    console.log(
      `REDIS_URL: ${process.env.REDIS_URL ? 'configured' : 'NOT CONFIGURED'}`,
    );

    // GOOGLE OAUTH
    console.log(`GOOGLE_CLIENT_ID: ${process.env.GOOGLE_CLIENT_ID ? 'configured' : 'NOT CONFIGURED'}`);
    console.log(`GOOGLE_CALLBACK_URL: ${process.env.GOOGLE_CALLBACK_URL}`);

    // GITHUB OAUTH
    console.log(`GITHUB_CLIENT_ID: ${process.env.GITHUB_CLIENT_ID ? 'configured' : 'NOT CONFIGURED'}`);
    console.log(`GITHUB_CLIENT_SECRET: ${process.env.GITHUB_CLIENT_SECRET ? 'configured' : 'NOT CONFIGURED'}`);
    console.log(`GITHUB_CALLBACK_URL: ${process.env.GITHUB_CALLBACK_URL}`);
  }

  void bootstrap();
