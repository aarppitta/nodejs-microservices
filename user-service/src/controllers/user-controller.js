import logger from '../utils/logger.js';
import { validateLogin, validateRegister } from '../utils/validation.js';
import { generateToken } from '../utils/generateToken.js';
import User from '../models/User.js';
import RefreshToken from '../models/Refresh-token.js';
//user registration

export const userRegister = async(req, res) => {
    logger.info("User registration initiated");
    try{
        //validate the schema
        const {error} = validateRegister(req.body);
        if(error){
            logger.warn("validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }

        //user exists
        const {username, email } = req.body;
        const existingUser =await User.findOne({$or: [{username}, {email}]});

        if(existingUser){
            logger.warn("User already exists");
            return res.status(400).json({
                success: false,
                message: "User with given username or email already exists"
            });
        }
            const newUser = new User({username, email, password: req.body.password});
            await newUser.save();

           logger.warn("User registered successfully", newUser._id);
           
            const {accessToken, refreshToken} = await generateToken(newUser);
            res.status(201).json({
                success: true,
                message: "User registered successfully",
                accessToken,
                refreshToken
            })

    }catch(error){
        logger.error("Internal Server Error", error);
        res.status(500).json({message: "Internal Server Error"});
    }
};

//user login 

export const userLogin = async (req, res) => {
    logger.info("User login initiated");
    try{

        const {error} = validateLogin(req.body);
        if(error){
            logger.warn("validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            })
        }

        const { email, password } = req.body;
        const user = await User.findOne({email});

        if(!user){
            logger.warn("Invalid email or password");
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            })
        }

        //user password valid or not
        const isValidPassword = await user.comparePassword(password);
        if(!isValidPassword){
            logger.warn("Invalid password");
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            })
        }

        //token

        const { accessToken, refreshToken } = await generateToken(user);
        res.status(200).json({
            success: true,
            message: "User logged in successfully",
            accessToken,
            refreshToken,
            userId: user._id
        })

    }catch(error){
        logger.error("Internal Server Error", error);
        res.status(500).json({message: "Internal Server Error"});
    }
}

//refresh token

export const refreshTokenUser = async(req, res) => {
    logger.info("Token refresh initiated");
    try{
        const { refreshToken } = req.body;
        if(!refreshToken){
            logger.warn("Refresh token not provided");
            return res.status(400).json({
                success: false,
                message: "Refresh token is required"
            });
        }

        const storedToken = await RefreshToken.findOne({token: refreshToken});
        if(!storedToken || storedToken.expiresAt < new Date()){
            logger.warn("Invalid refresh token");
            return res.status(400).json({
                success: false,
                message: "Invalid refresh token"
            });
        }

        const user = await User.findById(storedToken.user);
        if(!user){
            logger.warn("User not found");
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const { accessToken:newAccessToken, refreshToken:newRefreshToken } = await generateToken(user);
        
        //delete old refresh token
        await RefreshToken.deleteOne({_id: storedToken._id});
        res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        });

    }catch(error){
        logger.error("Internal Server Error", error);
        res.status(500).json({message: "Internal Server Error"});
    }
}

//logout

export const logout = async(req, res)=>{
    logger.info("User logout initiated");
    try{

        const { refreshToken } = req.body;
        if(!refreshToken){
            logger.warn("Refresh token not provided");
            return res.status(400).json({
                success: false,
                message: "Refresh token is required"
            });
        }

        await RefreshToken.deleteOne({token: refreshToken});
        logger.info("User logged out successfully");
        res.status(200).json({
            success: true,
            message: "User logged out successfully"
        });
    }catch(error){
        logger.error("Internal Server Error", error);
        res.status(500).json({message: "Internal Server Error"});
    }
}