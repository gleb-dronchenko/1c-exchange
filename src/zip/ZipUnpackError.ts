export class ZipUnpackError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipUnpackError';
  }
}
