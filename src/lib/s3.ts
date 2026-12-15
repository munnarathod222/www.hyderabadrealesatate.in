import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function isS3Configured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

export async function createPresignedUploadUrl(
  key: string,
  contentType: string
): Promise<{ uploadUrl: string; publicUrl: string; storageMode: "s3" | "local" }> {
  if (!isS3Configured()) {
    return {
      uploadUrl: `/api/media/local-upload?key=${encodeURIComponent(key)}`,
      publicUrl: `/uploads/${key}`,
      storageMode: "local",
    };
  }

  const client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });

  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET!,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
  const baseUrl =
    process.env.S3_PUBLIC_BASE_URL ||
    `https://${process.env.S3_BUCKET}.s3.amazonaws.com`;

  return {
    uploadUrl,
    publicUrl: `${baseUrl.replace(/\/$/, "")}/${key}`,
    storageMode: "s3",
  };
}
