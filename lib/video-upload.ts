import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import {
  createVideoUpload,
  getVideoUpload,
  updateVideoUpload,
  VideoUpload,
  VideoStatus,
} from "./db";

const S3_BUCKET = process.env.S3_BUCKET || "tanis-videos";
const S3_REGION = process.env.S3_REGION || "eu-central-1";
const PRESIGNED_URL_EXPIRY = 60 * 60; // 1 hour

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: S3_REGION,
      credentials: process.env.AWS_ACCESS_KEY_ID
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
          }
        : undefined,
    });
  }
  return s3Client;
}

export interface PresignedUploadResult {
  uploadId: string;
  uploadUrl: string;
  s3Key: string;
  expiresAt: string;
}

export interface VideoUploadStatus {
  uploadId: string;
  status: VideoStatus;
  fileSize: number | null;
  durationSeconds: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Generate a presigned URL for video upload
 */
export async function generatePresignedUpload(
  userId: string,
  fileName: string,
  fileSize: number,
  mimeType: string
): Promise<PresignedUploadResult> {
  const uploadId = crypto.randomUUID();
  const extension = fileName.split(".").pop() || "mp4";
  const s3Key = `videos/${userId}/${uploadId}.${extension}`;

  const client = getS3Client();

  const command = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: s3Key,
    ContentType: mimeType,
    ContentLength: fileSize,
    Metadata: {
      userId,
      uploadId,
      originalFileName: fileName,
    },
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: PRESIGNED_URL_EXPIRY,
  });

  const expiresAt = new Date(Date.now() + PRESIGNED_URL_EXPIRY * 1000).toISOString();

  // Create upload record
  createVideoUpload({
    id: uploadId,
    user_id: userId,
    s3_key: s3Key,
    status: "pending",
    file_size: fileSize,
    duration_seconds: null,
  });

  return {
    uploadId,
    uploadUrl,
    s3Key,
    expiresAt,
  };
}

/**
 * Confirm upload completion and start processing
 */
export async function confirmUpload(
  uploadId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const upload = getVideoUpload(uploadId);

  if (!upload) {
    return { success: false, error: "Upload not found" };
  }

  if (upload.user_id !== userId) {
    return { success: false, error: "Unauthorized" };
  }

  if (upload.status !== "pending" && upload.status !== "uploading") {
    return { success: false, error: "Upload already confirmed or processed" };
  }

  // Update status to processing
  updateVideoUpload(uploadId, { status: "processing" });

  // In a real implementation, this would trigger a Lambda or background job
  // to process the video (transcode, generate thumbnails, etc.)
  // For now, we'll simulate completion after a brief delay

  // Simulate async processing completion
  setTimeout(() => {
    updateVideoUpload(uploadId, {
      status: "completed",
      duration_seconds: 30, // Placeholder
    });
  }, 1000);

  return { success: true };
}

/**
 * Get upload status
 */
export function getUploadStatus(
  uploadId: string,
  userId: string
): VideoUploadStatus | null {
  const upload = getVideoUpload(uploadId);

  if (!upload || upload.user_id !== userId) {
    return null;
  }

  return {
    uploadId: upload.id,
    status: upload.status,
    fileSize: upload.file_size,
    durationSeconds: upload.duration_seconds,
    createdAt: upload.created_at,
    updatedAt: upload.updated_at,
  };
}

/**
 * Generate a presigned URL for video playback
 */
export async function generatePlaybackUrl(
  uploadId: string,
  userId: string
): Promise<string | null> {
  const upload = getVideoUpload(uploadId);

  if (!upload) {
    return null;
  }

  // Only allow playback of completed videos
  if (upload.status !== "completed") {
    return null;
  }

  const client = getS3Client();

  const command = new GetObjectCommand({
    Bucket: S3_BUCKET,
    Key: upload.s3_key,
  });

  const playbackUrl = await getSignedUrl(client, command, {
    expiresIn: PRESIGNED_URL_EXPIRY,
  });

  return playbackUrl;
}

/**
 * Mark upload as failed
 */
export function markUploadFailed(uploadId: string): boolean {
  const upload = getVideoUpload(uploadId);
  if (!upload) return false;

  updateVideoUpload(uploadId, { status: "failed" });
  return true;
}

/**
 * Get all uploads for a user
 */
export function getUserUploads(userId: string): VideoUpload[] {
  // This would need a new function in db.ts
  // For now, return empty array
  return [];
}
