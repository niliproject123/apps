import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config.js";

/** Private object storage: a Railway Bucket (S3 API) in production, local disk in development. */
export interface Storage {
  put(key: string, body: Buffer, mime: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

class DiskStorage implements Storage {
  constructor(private dir: string) {}
  private p(key: string) { return path.join(this.dir, key.replace(/\.\./g, "")); }
  async put(key: string, body: Buffer) { await fs.mkdir(path.dirname(this.p(key)), { recursive: true }); await fs.writeFile(this.p(key), body); }
  async get(key: string) { return fs.readFile(this.p(key)); }
  async remove(key: string) { await fs.rm(this.p(key), { force: true }); }
}

class S3Storage implements Storage {
  private s3: S3Client;
  constructor(private bucket: string) {
    this.s3 = new S3Client({
      region: config.s3.region,
      endpoint: config.s3.endpoint || undefined,
      forcePathStyle: !!config.s3.endpoint,
      credentials: { accessKeyId: config.s3.accessKeyId, secretAccessKey: config.s3.secretAccessKey },
    });
  }
  async put(key: string, body: Buffer, mime: string) {
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: mime }));
  }
  async get(key: string) {
    const r = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }
  async remove(key: string) { await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key })); }
}

export const storage: Storage = config.s3.bucket ? new S3Storage(config.s3.bucket) : new DiskStorage(config.uploadDir);
export const storageKind = config.s3.bucket ? "s3" : "disk";
