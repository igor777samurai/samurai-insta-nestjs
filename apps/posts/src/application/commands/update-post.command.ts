export class UpdatePostCommand {
  constructor(
    public readonly postId: number,
    public readonly authorId: number,
    public readonly description: string | null | undefined,
  ) {}
}
