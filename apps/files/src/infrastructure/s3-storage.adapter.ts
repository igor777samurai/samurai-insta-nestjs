import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import * as path from 'node:path';
import {
  FileStorageAdapter,
  UploadedFileResult,
  UploadFileInput,
} from '../application/ports/file-storage.adapter';

@Injectable()
export class S3StorageAdapter extends FileStorageAdapter {
  private readonly s3Client: S3Client;
  private readonly bucket: string;
  private readonly publicUrlBase: string;

  constructor(private readonly configService: ConfigService) {
    super();

    const endpoint = this.configService.getOrThrow<string>('S3_ENDPOINT');
    const region = this.configService.get<string>('S3_REGION') || 'us-east-1';
    const accessKeyId = this.configService.getOrThrow<string>('S3_ACCESS_KEY');
    const secretAccessKey =
      this.configService.getOrThrow<string>('S3_SECRET_KEY');

    this.bucket = this.configService.getOrThrow<string>('S3_BUCKET');
    // Позволяет легко подставить CDN домен в проде, а локально формирует URL через endpoint/bucket
    this.publicUrlBase =
      this.configService.get<string>('S3_PUBLIC_URL') ||
      `${endpoint.replace(/\/$/, '')}/${this.bucket}`;

    this.s3Client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },

      forcePathStyle: true, // НЕ ТРОГАТЬ РУКАМИ КРИТИЧНО  для локального RustFS / MinIO: обращение по path-style (localhost:9000/bucket)
    });
  }

  async uploadFile(input: UploadFileInput): Promise<UploadedFileResult> {
    const ext = path.extname(input.originalName) || '.jpg';
    const folder = input.folder || 'posts';
    const fileKey = `${folder}/${randomUUID()}${ext}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: fileKey,
        Body: input.buffer,
        ContentType: input.mimeType,
      }),
    );

    return {
      url: `${this.publicUrlBase}/${fileKey}`,
      fileKey,
    };
  }

  async deleteFile(fileKey: string): Promise<void> {
    await this.s3Client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: fileKey,
      }),
    );
  }
}
