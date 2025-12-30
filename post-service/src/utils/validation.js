import Joi from 'joi';
import joi from 'joi';

export const validateCreatePost = (data) => {
    const schema = joi.object({
        content: joi.string().min(1).max(5000).required(),
        mediaIds: Joi.array(),
    });
    return schema.validate(data);
}