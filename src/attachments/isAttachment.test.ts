import {
  ATTACHMENT_EXTENSIONS,
  getAttachmentExtensions,
  getMimeFromRequest,
  isAttachmentByFilename,
} from './index.js';

describe('isAttachment', () => {
  describe('isAttachmentByFilename', () => {
    it('returns true for image extensions', () => {
      expect(isAttachmentByFilename('photo.jpg')).toBe(true);
      expect(isAttachmentByFilename('photo.jpeg')).toBe(true);
      expect(isAttachmentByFilename('img.png')).toBe(true);
      expect(isAttachmentByFilename('x.gif')).toBe(true);
      expect(isAttachmentByFilename('x.webp')).toBe(true);
      expect(isAttachmentByFilename('x.svg')).toBe(true);
      expect(isAttachmentByFilename('x.ico')).toBe(true);
    });

    it('returns true for document extensions', () => {
      expect(isAttachmentByFilename('doc.pdf')).toBe(true);
      expect(isAttachmentByFilename('file.doc')).toBe(true);
      expect(isAttachmentByFilename('file.docx')).toBe(true);
      expect(isAttachmentByFilename('data.xls')).toBe(true);
      expect(isAttachmentByFilename('data.xlsx')).toBe(true);
      expect(isAttachmentByFilename('readme.txt')).toBe(true);
    });

    it('returns false for xml and unknown extensions', () => {
      expect(isAttachmentByFilename('import.xml')).toBe(false);
      expect(isAttachmentByFilename('offers.xml')).toBe(false);
      expect(isAttachmentByFilename('file.xyz')).toBe(false);
      expect(isAttachmentByFilename('noext')).toBe(false);
    });

    it('is case insensitive', () => {
      expect(isAttachmentByFilename('file.PDF')).toBe(true);
      expect(isAttachmentByFilename('file.JPG')).toBe(true);
    });

    it('uses custom extensions when provided', () => {
      const custom = getAttachmentExtensions(['zip']);

      expect(isAttachmentByFilename('archive.zip', custom)).toBe(true);
      expect(isAttachmentByFilename('import.xml', custom)).toBe(false);
    });
  });

  describe('getAttachmentExtensions', () => {
    it('returns built-in set when no additional', () => {
      const set = getAttachmentExtensions();

      expect(set).toBe(ATTACHMENT_EXTENSIONS);
      expect(set.has('pdf')).toBe(true);
    });

    it('merges additional extensions in lower case', () => {
      const set = getAttachmentExtensions(['ZIP']);

      expect(set.has('zip')).toBe(true);
      expect(set.has('pdf')).toBe(true);
    });
  });

  describe('getMimeFromRequest', () => {
    it('returns content-type without parameters', () => {
      const req = { headers: { 'content-type': 'image/jpeg' } } as any;

      expect(getMimeFromRequest(req)).toBe('image/jpeg');
    });

    it('strips parameters', () => {
      const req = { headers: { 'content-type': 'application/pdf; charset=utf-8' } } as any;

      expect(getMimeFromRequest(req)).toBe('application/pdf');
    });

    it('returns undefined when no content-type', () => {
      const req = { headers: {} } as any;

      expect(getMimeFromRequest(req)).toBeUndefined();
    });

    it('returns undefined when content-type is not string', () => {
      const req = { headers: { 'content-type': ['a', 'b'] } } as any;

      expect(getMimeFromRequest(req)).toBeUndefined();
    });
  });
});
