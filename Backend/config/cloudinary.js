const { v2: cloudinary } = require('cloudinary');

function getCloudinaryConfigStatus() {
  if (process.env.CLOUDINARY_URL) {
    return { configured: true };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return { configured: true };
  }

  return { configured: false };
}

const { configured: isCloudinaryConfigured } = getCloudinaryConfigStatus();

if (!isCloudinaryConfigured) {
  console.warn(
    'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) in Backend/.env.'
  );
}

/**
 * Upload a Buffer (PDF or image) to Cloudinary and resolve with the upload result.
 */
function uploadResumeBuffer(buffer, { publicId, resourceType }) {
  const status = getCloudinaryConfigStatus();
  if (!status.configured) {
    return Promise.reject(
      new Error(
        'Cloudinary is not configured on the server. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to Backend/.env.'
      )
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'outreachpilot/resumes',
        public_id: publicId,
        resource_type: resourceType,
        overwrite: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result);
      }
    );

    stream.end(buffer);
  });
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadResumeBuffer,
};
