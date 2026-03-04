import {
  isZipBuffer,
  unpackZipToEntries,
  isXmlEntryPath,
  ZipUnpackError,
} from './index.js';
import archiver from 'archiver';

function createZipBuffer(
  entries: Array<{ name: string; content: string | Buffer }>
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const archive = archiver('zip', { zlib: { level: 0 } });
    archive.on('data', (chunk: Buffer) => chunks.push(chunk));
    archive.on('error', reject);
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    for (const e of entries) {
      archive.append(
        typeof e.content === 'string' ? Buffer.from(e.content, 'utf-8') : e.content,
        { name: e.name }
      );
    }
    archive.finalize();
  });
}

describe('unpackExchangeZip', () => {
  describe('isZipBuffer', () => {
    it('returns true for PK signature', () => {
      expect(isZipBuffer(Buffer.from([0x50, 0x4b, 0x03, 0x04]))).toBe(true);
    });
    it('returns false for empty or short buffer', () => {
      expect(isZipBuffer(Buffer.alloc(0))).toBe(false);
      expect(isZipBuffer(Buffer.from([0x50]))).toBe(false);
    });
    it('returns false for non-ZIP buffer', () => {
      expect(isZipBuffer(Buffer.from('<xml/>'))).toBe(false);
    });
  });

  describe('isXmlEntryPath', () => {
    it('returns true for .xml extension', () => {
      expect(isXmlEntryPath('import.xml')).toBe(true);
      expect(isXmlEntryPath('path/offers.xml')).toBe(true);
    });
    it('returns false for other extensions', () => {
      expect(isXmlEntryPath('image.jpg')).toBe(false);
      expect(isXmlEntryPath('import_files/f/1.jpg')).toBe(false);
    });
  });

  describe('unpackZipToEntries', () => {
    it('returns entries with normalized paths and content', async () => {
      const zip = await createZipBuffer([
        { name: 'import.xml', content: '<root/>' },
        { name: 'import_files/f/photo.jpg', content: Buffer.from([0xff, 0xd8]) },
      ]);
      const entries = await unpackZipToEntries(zip, 10000);
      expect(entries).toHaveLength(2);
      const byPath = Object.fromEntries(entries.map((e) => [e.path, e.content]));
      expect(byPath['import.xml'].toString()).toBe('<root/>');
      expect(byPath['import_files/f/photo.jpg'].equals(Buffer.from([0xff, 0xd8]))).toBe(true);
    });

    it('skips directory entries', async () => {
      const zip = await createZipBuffer([
        { name: 'dir/', content: '' },
        { name: 'file.txt', content: 'hi' },
      ]);
      const entries = await unpackZipToEntries(zip, 10000);
      expect(entries).toHaveLength(1);
      expect(entries[0].path).toBe('file.txt');
    });

    it('throws ZipUnpackError when buffer is not ZIP', async () => {
      const notZip = Buffer.from('not a zip');
      await expect(unpackZipToEntries(notZip, 10000)).rejects.toThrow(ZipUnpackError);
    });

    it('throws when unpacked size exceeds limit', async () => {
      const zip = await createZipBuffer([
        { name: 'a.txt', content: '12345' },
      ]);
      await expect(unpackZipToEntries(zip, 2)).rejects.toThrow(ZipUnpackError);
      await expect(unpackZipToEntries(zip, 2)).rejects.toThrow(/exceeds limit/);
    });
  });
});
