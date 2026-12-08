import fs from 'fs';
import path from 'path';

/**
 * Utility for managing upload directory during tests
 */
export class StorageHelper {
  private static readonly UPLOAD_DIR = path.join(__dirname, '../../../dev/upload');

  static getUploadDir(): string {
    return this.UPLOAD_DIR;
  }

  static cleanUploadDir(): void {
    if (fs.existsSync(this.UPLOAD_DIR)) {
      const files = fs.readdirSync(this.UPLOAD_DIR);
      for (const file of files) {
        fs.unlinkSync(path.join(this.UPLOAD_DIR, file));
      }
    }
  }

  static fileExists(filename: string): boolean {
    const filePath = path.join(this.UPLOAD_DIR, filename);
    return fs.existsSync(filePath);
  }

  static getFileContent(filename: string): string {
    const filePath = path.join(this.UPLOAD_DIR, filename);
    return fs.readFileSync(filePath, 'utf8');
  }

  static getUploadedFilePath(filename: string): string {
    return path.join(this.UPLOAD_DIR, filename);
  }
}
