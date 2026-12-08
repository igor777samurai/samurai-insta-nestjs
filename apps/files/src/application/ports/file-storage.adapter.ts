export interface UploadFileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder?: string;
}

export interface UploadedFileResult {
  url: string;
  fileKey: string;
}

export abstract class FileStorageAdapter {
  abstract uploadFile(input: UploadFileInput): Promise<UploadedFileResult>;
  abstract deleteFile(fileKey: string): Promise<void>;
}
