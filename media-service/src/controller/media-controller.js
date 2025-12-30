import logger from '../utils/logger.js';
import { uploadMediaToCloudinary } from '../utils/cloudinary.js';
import Media from '../models/Media.js';

export const mediaUpload = async (req, res) => {
  logger.info('Media upload request received');

  try {
    if (!req.file) {
      logger.warn('No file provided in the request');
      return res.status(400).json({ message: 'No file provided', success: false });
    }

    const { originalname, mimetype, buffer } = req.file;
    const userId = req.userId; 

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized', success: false });
    }

    const cloudinaryResult = await uploadMediaToCloudinary(req.file);

    const newlyCreatedMedia = new Media({
      publicId: cloudinaryResult.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: cloudinaryResult.secure_url,
      userId
    });

    await newlyCreatedMedia.save();

    return res.status(201).json({
      message: 'Media uploaded successfully',
      success: true,
      data: newlyCreatedMedia
    });

  } catch (error) {
    logger.error('Error during media upload:', error);
    return res.status(500).json({ message: 'Internal server error', success: false });
  }
};

export const getAllMedia = async(req, res)=>{

    try{
        const result = await Media.find({});
        res.status(200).json({ 
            success: true, 
            message: "Media fetched successfully", 
            data: result });
    }catch(error){
        logger.error("Error fetching media", error);
        res.status(500).json({ 
            success: false, 
            message: "Internal Server Error" }); 
    }
}

