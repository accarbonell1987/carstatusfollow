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

/**
 * Links are signed as if at the start of a six-hour window, so the same file gets the same
 * link all that time and the browser serves it from its cache instead of downloading every
 * thumbnail again on each screen. They last the window plus the TTL: a link is never valid
 * for less than the TTL after it is handed out.
 */
const SIGNING_WINDOW_SECONDS = 6 * 60 * 60;

/** A file's key never gets other content (each upload has its own id), so it can be kept. */
const CACHE_CONTROL = 'private, max-age=31536000, immutable';

export function stableSigning(
  nowMs: number,
  ttlSeconds: number
): { signingDate: Date; expiresIn: number } {
  const windowMs = SIGNING_WINDOW_SECONDS * 1000;
  return {
    signingDate: new Date(Math.floor(nowMs / windowMs) * windowMs),
    expiresIn: SIGNING_WINDOW_SECONDS + ttlSeconds,
  };
}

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
        CacheControl: CACHE_CONTROL,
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
    // The response header covers files stored before CacheControl was set on upload.
    return getSignedUrl(
      this.signingClient,
      new GetObjectCommand({
        Bucket: this.options.bucket,
        Key: key,
        ResponseCacheControl: CACHE_CONTROL,
      }),
      stableSigning(Date.now(), this.options.urlTtlSeconds)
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
