import fs from "fs";
import path from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env";

interface StorageDriver {
  save(key: string, buffer: Buffer, mimeType: string): Promise<void>;
  readStream(key: string): Promise<NodeJS.ReadableStream>;
  remove(key: string): Promise<void>;
}

// Used for local development when no S3-compatible credentials are configured.
class LocalDiskStorage implements StorageDriver {
  constructor(private dir: string) {
    fs.mkdirSync(dir, { recursive: true });
  }

  async save(key: string, buffer: Buffer): Promise<void> {
    await fs.promises.writeFile(path.join(this.dir, key), buffer);
  }

  async readStream(key: string): Promise<NodeJS.ReadableStream> {
    const filePath = path.join(this.dir, key);
    if (!fs.existsSync(filePath)) throw new Error("FILE_NOT_FOUND");
    return fs.createReadStream(filePath);
  }

  async remove(key: string): Promise<void> {
    await fs.promises.unlink(path.join(this.dir, key)).catch(() => undefined);
  }
}

// Works against any S3-compatible provider (Backblaze B2, Cloudflare R2,
// AWS S3, etc.) — only the endpoint/region differ between them.
// forcePathStyle is required for Backblaze B2's S3-compatible API.
class S3CompatibleStorage implements StorageDriver {
  private client: S3Client;

  constructor(
    private bucket: string,
    endpoint: string,
    region: string,
    accessKeyId: string,
    secretAccessKey: string
  ) {
    this.client = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async save(key: string, buffer: Buffer, mimeType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: buffer, ContentType: mimeType })
    );
  }

  async readStream(key: string): Promise<NodeJS.ReadableStream> {
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    if (!result.Body) throw new Error("FILE_NOT_FOUND");
    return result.Body as NodeJS.ReadableStream;
  }

  async remove(key: string): Promise<void> {
    await this.client
      .send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
      .catch(() => undefined);
  }
}

function buildStorage(): StorageDriver {
  const { s3Endpoint, s3Region, s3AccessKeyId, s3SecretAccessKey, s3Bucket } = env;
  if (s3Endpoint && s3Region && s3AccessKeyId && s3SecretAccessKey && s3Bucket) {
    return new S3CompatibleStorage(s3Bucket, s3Endpoint, s3Region, s3AccessKeyId, s3SecretAccessKey);
  }
  return new LocalDiskStorage(env.uploadsDir);
}

export const resumeStorage: StorageDriver = buildStorage();
