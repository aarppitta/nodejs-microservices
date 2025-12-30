import express from 'express';
import { userRegister, userLogin, refreshTokenUser, logout } from '../controllers/user-controller.js';
const router = express.Router();

//user registration
router.post('/register', userRegister);

//user login
router.post('/login', userLogin);

//refresh token
router.post('/refresh-token', refreshTokenUser);

//user logout
router.post('/logout', logout);

export default router;