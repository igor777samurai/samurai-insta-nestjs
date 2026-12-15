import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { FilesMessageController } from './files-message.controller';
import { S3StorageAdapter } from './infrastructure/s3-storage.adapter';
import {FileStorageAdapter} from "./application/ports/file-storage.adapter";
import { SupabaseStorageAdapter } from './infrastructure/supabase-storage.adapter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [FilesMessageController],
  providers: [
    {
      provide: FileStorageAdapter,
      useClass: SupabaseStorageAdapter,
      // useClass: S3StorageAdapter,
    },
  ],
})
export class FilesModule {}
