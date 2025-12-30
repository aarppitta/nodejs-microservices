import mongoose from 'mongoose';
import argon2 from 'argon2';

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    createdAt: { type: Date, default: Date.now },
}, 
{ timestamps: true });


// argon2 is for hashing the password before saving to the database
userSchema.pre('save', async function(next){
    if(this.isModified('password')){
        try{
        this.password = await argon2.hash(this.password);
        } catch(err){
            return next(err);
        }
    }
});


userSchema.methods.comparePassword = async function(candidatePassword){
    try{
        return await argon2.verify(this.password, candidatePassword);
    }catch(err){
        throw new Error('Error comparing passwords');
    }
}

userSchema.index({username:"text"});

const User = mongoose.model('User', userSchema);
export default User;