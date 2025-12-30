import Search from "../models/Search.js";
import logger from "../utils/logger.js";

export async function handlePostCreated(event){
    try{
        const newSearchPost = new Search({
            postId: event.postId,
            userId: event.userId,
            content: event.content,
            createdAt: event.createdAt
        });
        await newSearchPost.save();
        logger.info(`Search entry created for postId: ${event.postId}, ${newSearchPost._id.toString()}`);
    }catch(error){
        logger.error("Error handling post.created event:", error);
    }
}