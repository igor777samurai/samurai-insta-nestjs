
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import * as path from 'node:path';

import {
  FileStorageAdapter,
  UploadedFileResult,
  UploadFileInput,
} from '../application/ports/file-storage.adapter';

@Injectable()
export class SupabaseStorageAdapter extends FileStorageAdapter {
  private readonly supabase: SupabaseClient;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    super();

    const supabaseUrl =
      this.configService.getOrThrow<string>('SUPABASE_URL');

    const supabaseSecretKey =
      this.configService.getOrThrow<string>('SUPABASE_SECRET_KEY');

    this.bucket =
      this.configService.get<string>('SUPABASE_STORAGE_BUCKET') ||
      'post-images';

    this.supabase = createClient(supabaseUrl, supabaseSecretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  async uploadFile(input: UploadFileInput): Promise<UploadedFileResult> {
    const ext = path.extname(input.originalName) || '.jpg';
    const folder = input.folder || 'posts';
    const fileKey = `${folder}/${randomUUID()}${ext}`;

    const { error } = await this.supabase.storage
      .from(this.bucket)
      .upload(fileKey, input.buffer, {
        contentType: input.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase upload failed: ${error.message}`);
    }

    const { data } = this.supabase.storage
      .from(this.bucket)
      .getPublicUrl(fileKey);

    return {
      url: data.publicUrl,
      fileKey,
    };
  }

  async deleteFile(fileKey: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(this.bucket)
      .remove([fileKey]);

    if (error) {
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
  }
}
