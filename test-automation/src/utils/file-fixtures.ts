import fs from 'fs';
import path from 'path';

/**
 * Utility for creating test fixture files
 */

const FIXTURES_DIR = path.join(__dirname, '../../fixtures');

export class FileFixtures {
  static ensureFixturesDir(): void {
    if (!fs.existsSync(FIXTURES_DIR)) {
      fs.mkdirSync(FIXTURES_DIR, { recursive: true });
    }
  }

  static getFixturePath(filename: string): string {
    return path.join(FIXTURES_DIR, filename);
  }

  static createValidPdf(filename: string = 'valid.pdf'): string {
    this.ensureFixturesDir();
    const filePath = this.getFixturePath(filename);

    const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/Resources <<
/Font <<
/F1 <<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
>>
>>
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
100 700 Td
(Test PDF) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000317 00000 n
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
409
%%EOF`;

    fs.writeFileSync(filePath, pdfContent);
    return filePath;
  }

  static createLargePdf(filename: string = 'large.pdf', sizeMB: number = 51): string {
    this.ensureFixturesDir();
    const filePath = this.getFixturePath(filename);

    const sizeBytes = sizeMB * 1024 * 1024;
    const buffer = Buffer.alloc(sizeBytes);
    buffer.write('%PDF-1.4\n', 0);
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

  static createNonPdfFile(filename: string, content: string | Buffer): string {
    this.ensureFixturesDir();
    const filePath = this.getFixturePath(filename);
    fs.writeFileSync(filePath, content);
    return filePath;
  }

  static createJpegFile(filename: string = 'image.jpg'): string {
    const jpegHeader = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
    return this.createNonPdfFile(filename, jpegHeader);
  }

  static createTextFile(filename: string = 'document.txt', content: string = 'This is a text file'): string {
    return this.createNonPdfFile(filename, content);
  }

  static cleanup(): void {
    if (fs.existsSync(FIXTURES_DIR)) {
      const files = fs.readdirSync(FIXTURES_DIR);
      for (const file of files) {
        fs.unlinkSync(path.join(FIXTURES_DIR, file));
      }
    }
  }
}
