export class DeletePostCommand {
  constructor(
    public readonly postId: number,
    public readonly authorId: number,
  ) {}
}
