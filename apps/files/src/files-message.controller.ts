import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices'; //  НЕ ЗАБЫТЬ ДОБАВИТЬ Payload, RpcException
import {FileStorageAdapter} from "./application/ports/file-storage.adapter";

export interface UploadFileMessageDto {
  bufferBase64: string;
  originalName: string;
  mimeType: string;
  folder?: string;
}

@Controller()
export class FilesMessageController {
  constructor(private readonly fileStorage: FileStorageAdapter) {}

  @MessagePattern({ cmd: 'files.ping' })
  ping() {
    return {
      service: 'file-service',
      status: 'ok',
      message: 'Files microservice is working!',
    };
  }

  @MessagePattern({ cmd: 'files.upload' })
  async uploadFile(@Payload() payload: UploadFileMessageDto) {
    try {
      const buffer = Buffer.from(payload.bufferBase64, 'base64');

      return await this.fileStorage.uploadFile({
        buffer,
        originalName: payload.originalName,
        mimeType: payload.mimeType,
        folder: payload.folder,
      });
    } catch (error) {
      throw new RpcException({
        statusCode: 500,
        message: 'Failed to upload file to S3 storage',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }

  @MessagePattern({ cmd: 'files.delete' })
  async deleteFiles(@Payload() payload: { fileKeys: string[] }) {
    try {
      await Promise.all(
        payload.fileKeys.map((key) => this.fileStorage.deleteFile(key)),
      );
      return { success: true };
    } catch (error) {
      throw new RpcException({
        statusCode: 500,
        message: 'Failed to delete files from S3 storage',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
