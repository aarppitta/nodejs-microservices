import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import RefreshToken from '../models/Refresh-token.js';

export const generateToken = async (user) => {
    const accessToken =jwt.sign({
        id: user._id,
        username: user.username,
        email: user.email
    }, 
    process.env.JWT_SECRET, {expiresIn: '15m'});


const refreshToken = crypto.randomBytes(40).toString('hex');
const expiresAt =new Date();
expiresAt.setDate(expiresAt.getDate() +7); //refresh token expires in 7 days


await RefreshToken.create({
    token: refreshToken,
    user:user._id,
    expiresAt
})

return {accessToken, refreshToken};

}