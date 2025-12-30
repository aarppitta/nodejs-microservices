import logger from "../utils/logger.js";
import { validateCreatePost } from "../utils/validation.js";
import Post from "../models/Post.js";
import { publishEvent } from "../utils/rabbitmq.js";

async function invalidPostCache(req, input) {
    const keys = await req.redisClient.keys('Posts:*');
    if (keys.length > 0) {
        logger.info("Invalidating post cache");
        await req.redisClient.del(keys);
    }
}

export const getPostById = async (req, res) => {
    logger.info("Fetching a single post");
    try {
        const postId = req.params.id;
        const cachekey = 'Post:' + postId;

        const cachedPost = await req.redisClient.get(cachekey);
        if (cachedPost) {
            logger.info("Serving post from cache");
            return res.json(JSON.parse(cachedPost));
        }

        const postById = await Post.findById(postId);
        if (!postById) {
            logger.warn(`Post not found with id: ${postId}`);
            return res.status(404).json({
                success: false,
                message: "Post not found"
            });
        }

        await req.redisClient.setex(cachekey, 3600, JSON.stringify(postById));
        return res.status(200).json({
            success: true,
            message: "Post fetched successfully",
            data: postById
        });

    } catch (error) {
        logger.error("Error fetching post", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

export const createPost = async (req, res) => {
    logger.info("Creating a new post");
    try {
        const { error } = validateCreatePost(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }

        const { content, mediaIds } = req.body;
        const newlyCreatedPost = new Post({
            user: req.userId,
            content,
            mediaIds: mediaIds || []
        });

        await newlyCreatedPost.save();

        await publishEvent('post.created', {
            postId: newlyCreatedPost._id.toString(),
            userId: newlyCreatedPost.user,
            content: newlyCreatedPost.content,
            createdAt: newlyCreatedPost.createdAt
        });

        await invalidPostCache(req, newlyCreatedPost._id.toString());

        return res.status(201).json({
            success: true,
            message: "Post created successfully",
            data: newlyCreatedPost
        });

    } catch (error) {
        logger.error("Error creating post", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

export const deletePost = async (req, res) => {
    logger.info("Deleting a post");
    try {
        const deletedPost = await Post.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        });

        if (!deletedPost) {
            logger.warn(`Post not found or unauthorized delete attempt: ${req.params.id}`);
            return res.status(404).json({
                success: false,
                message: "Post not found or unauthorized"
            });
        }

        await publishEvent('post.deleted', {
            postId: deletedPost._id.toString(),
            userId: req.userId,
            mediaIds: deletedPost.mediaIds
        });

        await invalidPostCache(req, req.params.id);

        logger.info(`Post deleted successfully: ${req.params.id}`);
        return res.status(200).json({
            success: true,
            message: "Post deleted successfully"
        });

    } catch (error) {
        logger.error("Error deleting post", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
