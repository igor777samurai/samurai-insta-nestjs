export class GetUserPostsQuery {
  constructor(
    public readonly userId: number,
    public readonly cursor?: number,
    public readonly limit: number = 8,
  ) {}
}
