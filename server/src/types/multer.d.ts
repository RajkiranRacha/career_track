// Minimal hand-written types for multer v2, which does not ship its own
// TypeScript definitions yet and is not compatible with the v1-targeted
// @types/multer package. Covers only the API surface this project uses.
declare module "multer" {
  import { Request, RequestHandler } from "express";

  namespace multer {
    interface File {
      fieldname: string;
      originalname: string;
      encoding: string;
      mimetype: string;
      size: number;
      destination: string;
      filename: string;
      path: string;
      buffer: Buffer;
    }

    type FileFilterCallback = (error: Error | null, acceptFile?: boolean) => void;

    interface DiskStorageOptions {
      destination?: string | ((req: Request, file: File, cb: (error: Error | null, destination: string) => void) => void);
      filename?: (req: Request, file: File, cb: (error: Error | null, filename: string) => void) => void;
    }

    interface StorageEngine {
      _handleFile(req: Request, file: File, cb: (error?: unknown, info?: Partial<File>) => void): void;
      _removeFile(req: Request, file: File, cb: (error: Error | null) => void): void;
    }

    interface Options {
      storage?: StorageEngine;
      limits?: { fileSize?: number };
      fileFilter?: (req: Request, file: File, cb: FileFilterCallback) => void;
    }

    interface Multer {
      single(fieldName: string): RequestHandler;
      array(fieldName: string, maxCount?: number): RequestHandler;
      fields(fields: { name: string; maxCount?: number }[]): RequestHandler;
      none(): RequestHandler;
    }
  }

  function multer(options?: multer.Options): multer.Multer;
  namespace multer {
    function diskStorage(options: DiskStorageOptions): StorageEngine;
    function memoryStorage(): StorageEngine;
  }

  export = multer;
}

declare namespace Express {
  interface Request {
    file?: import("multer").File;
    files?: import("multer").File[] | Record<string, import("multer").File[]>;
  }
}
