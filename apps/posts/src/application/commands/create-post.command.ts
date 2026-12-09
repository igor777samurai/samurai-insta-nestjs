export class CreatePostCommand {
  constructor(
    public readonly authorId: number,
    public readonly description: string | null | undefined,
    public readonly images: {
      url: string;
      fileKey: string;
      order: number;
    }[],
  ) {}
}
