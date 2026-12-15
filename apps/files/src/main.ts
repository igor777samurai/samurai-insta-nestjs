
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { FilesModule } from './files.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    FilesModule,
    {
      transport: Transport.TCP,
      options: {
        host: process.env.HOST || '0.0.0.0',
        port: Number(process.env.PORT) || 4486,
      },
    },
  );

  const configService = app.get(ConfigService);

  const supabaseUrl = configService.get<string>('SUPABASE_URL');
  const supabaseSecretKey = configService.get<string>('SUPABASE_SECRET_KEY');
  const bucket = configService.get<string>('SUPABASE_STORAGE_BUCKET');

  if (!supabaseUrl || !supabaseSecretKey || !bucket) {
    throw new Error(
      'Supabase configuration is incomplete. Check SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_STORAGE_BUCKET.',
    );
  }

  await app.listen();

  const port = Number(process.env.PORT) || 4486;

  console.log(`Files microservice is running on port ${port}`);
  console.log(`SERVICE: ${process.env.SERVICE}`);
  console.log(`HOST: ${process.env.HOST || '0.0.0.0'}`);
  console.log(`SUPABASE_URL: ${supabaseUrl}`);
  console.log(`SUPABASE_STORAGE_BUCKET: ${bucket}`);
  console.log(
    `SUPABASE_SECRET_KEY: ${supabaseSecretKey ? 'configured' : 'NOT CONFIGURED'}`,
  );
}

void bootstrap();
