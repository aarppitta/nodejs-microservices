import logger from "../utils/logger.js";
import { deleteMediaFromCloudinary } from "../utils/cloudinary.js";
import Media from "../models/Media.js";

export const handlePostDeleted = async (event) => {
    console.log(event, 'event1');

    const { postId, mediaIds } = event;
    try{
        const mediaToDelete = await Media.find({_id: { $in: mediaIds } });

        for(const media of mediaToDelete){
            await deleteMediaFromCloudinary(media.publicId);
            await Media.findByIdAndDelete(media._id);
            logger.info(`Deleted media ${media._id} from Cloudinary and database id: ${postId}`);
        }
        logger.info(`Handled post.deleted event for postId: ${postId}`);
    }catch(error){
        logger.error("Error handling post.deleted event", error);
    }
}