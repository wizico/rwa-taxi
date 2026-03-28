import { NextRequest, NextResponse } from 'next/server';
import {
  S3Client,
  PutObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
  PutBucketPolicyCommand,
} from '@aws-sdk/client-s3';

const BUCKET = process.env.MINIO_BUCKET || 'drivetoken';

// M6: Promise-based lock prevents race condition on concurrent uploads
let ensurePromise: Promise<void> | null = null;

function getS3Client() {
  return new S3Client({
    endpoint: process.env.MINIO_ENDPOINT || 'http://localhost:9000',
    region: 'us-east-1',
    credentials: {
      accessKeyId: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    },
    forcePathStyle: true,
  });
}

async function ensureBucket(s3: S3Client) {
  if (ensurePromise) return ensurePromise;
  ensurePromise = (async () => {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: BUCKET }));
    } catch {
      await s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
      await s3.send(new PutBucketPolicyCommand({
        Bucket: BUCKET,
        Policy: JSON.stringify({
          Version: '2012-10-17',
          Statement: [{
            Sid: 'PublicRead',
            Effect: 'Allow',
            Principal: '*',
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${BUCKET}/*`],
          }],
        }),
      }));
      console.log(`Created MinIO bucket "${BUCKET}" with public-read policy`);
    }
  })();
  return ensurePromise;
}

/**
 * POST /api/upload
 * Uploads a car photo to MinIO (S3-compatible).
 * Returns the public URL that gets stored on-chain in Token-2022 metadata.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only images allowed' }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image too large (max 5MB)' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = file.name.split('.').pop() || 'jpg';
    const key = `cars/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const endpoint = process.env.MINIO_ENDPOINT;

    if (!endpoint) {
      // Fallback: save locally if MinIO is not configured
      const { writeFile, mkdir } = await import('fs/promises');
      const path = await import('path');
      const filename = key.replace('cars/', '');
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      const localUrl = `/uploads/${filename}`;
      return NextResponse.json({
        url: localUrl,
        storage: 'local',
      });
    }

    // Upload to MinIO with graceful fallback
    try {
      const s3 = getS3Client();
      await ensureBucket(s3);
      await s3.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      }));

      const publicUrl = `${endpoint}/${BUCKET}/${key}`;
      return NextResponse.json({
        url: publicUrl,
        key,
        bucket: BUCKET,
        storage: 'minio',
      });
    } catch (s3Err: any) {
      console.warn(`MinIO upload failed (${s3Err.code || s3Err.message}), falling back to local`);
      const { writeFile, mkdir } = await import('fs/promises');
      const path = await import('path');
      const filename = key.replace('cars/', '');
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      const localUrl = `/uploads/${filename}`;
      return NextResponse.json({
        url: localUrl,
        storage: 'local-fallback',
      });
    }
  } catch (err: any) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: err.message || 'Upload failed' }, { status: 500 });
  }
}
