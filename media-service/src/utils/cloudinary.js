import dotenv from 'dotenv';
dotenv.config(); 

import { v2 as cloudinary } from 'cloudinary';
import logger from './logger.js';


if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  logger.error('Missing Cloudinary environment variables!');
  throw new Error('Missing Cloudinary environment variables');
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadMediaToCloudinary = (file) => {
  if (!file?.buffer) throw new Error("No file buffer provided");

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: 'auto' },
      (error, result) => {
        if (error) {
          logger.error('Cloudinary upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    uploadStream.end(file.buffer);
  });

};

export const deleteMediaFromCloudinary = async(publicId) => {
    try{
        const result = await cloudinary.uploader.destroy(publicId);
        logger.info(`Cloudinary deletion result for ${publicId}:`, result);
        return result; 
    }catch(error){
        logger.error('Cloudinary deletion error:', error);
        throw error;
    }
}