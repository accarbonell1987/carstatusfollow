import {
  DeleteObjectsCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import type { PhotoStorage, StoredFile } from './photo-storage.js';

const MAX_KEYS_PER_DELETE = 1000;

export interface S3PhotoStorageOptions {
  /** Empty for AWS itself; the account URL for R2; http://localhost:9000 for MinIO. */
  endpoint: string | undefined;
  /** Signs photo links for this host instead, when browsers reach the store elsewhere. */
  publicEndpoint: string | undefined;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** MinIO needs bucket-in-path URLs; AWS and R2 work either way. */
  forcePathStyle: boolean;
  urlTtlSeconds: number;
}

/** Any S3-compatible store: Cloudflare R2, Amazon S3 or MinIO in development. */
export class S3PhotoStorage implements PhotoStorage {
  private readonly client: S3Client;
  private readonly signingClient: S3Client;

  constructor(private readonly options: S3PhotoStorageOptions) {
    this.client = this.createClient(options.endpoint);
    this.signingClient = options.publicEndpoint
      ? this.createClient(options.publicEndpoint)
      : this.client;
  }

  private createClient(endpoint: string | undefined): S3Client {
    return new S3Client({
      region: this.options.region,
      ...(endpoint ? { endpoint } : {}),
      forcePathStyle: this.options.forcePathStyle,
      credentials: {
        accessKeyId: this.options.accessKeyId,
        secretAccessKey: this.options.secretAccessKey,
      },
    });
  }

  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.options.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    );
  }

  async get(key: string): Promise<StoredFile | null> {
    try {
      const object = await this.client.send(
        new GetObjectCommand({ Bucket: this.options.bucket, Key: key })
      );
      if (!object.Body) {
        return null;
      }
      return {
        body: await object.Body.transformToByteArray(),
        contentType: object.ContentType ?? 'application/octet-stream',
      };
    } catch (error) {
      // A missing file is an answer, not a failure: the caller turns it into a 404.
      if (error instanceof NoSuchKey) {
        return null;
      }
      throw error;
    }
  }

  urlFor(key: string): Promise<string> {
    return getSignedUrl(
      this.signingClient,
      new GetObjectCommand({ Bucket: this.options.bucket, Key: key }),
      { expiresIn: this.options.urlTtlSeconds }
    );
  }

  // S3 takes up to 1000 keys per DeleteObjects; a shop reset can hand over more.
  async remove(keys: string[]): Promise<void> {
    for (let start = 0; start < keys.length; start += MAX_KEYS_PER_DELETE) {
      const batch = keys.slice(start, start + MAX_KEYS_PER_DELETE);
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.options.bucket,
          Delete: { Objects: batch.map((key) => ({ Key: key })), Quiet: true },
        })
      );
    }
  }
}
