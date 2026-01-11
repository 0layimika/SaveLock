import {BadRequestException, Injectable, InternalServerErrorException, NotFoundException} from '@nestjs/common';
import {CreateParentDto, LoginDto, VerifyOTPDto} from "./dto/createparent.dto";
import {InjectModel} from "@nestjs/mongoose";
import {Parent, ParentDocument} from "./parent.schema";
import {Model, Types} from "mongoose";
import * as bcrypt from "bcrypt";
import {MailerService, Template} from "../mailer/mailer.service";
import {JwtServiceCustom} from "../jwt/jwt.service";
import {ForgotPasswordDTO, ResetTokenDTO} from "./dto/forgotpassword.dto";
import {randomBytes} from "crypto"
import {CreateChildDto, UpdateChildDto} from "../child/dto/createchild.dto";
import {ChildService} from "../child/child.service";
import {WalletService} from "../wallet/wallet.service";

@Injectable()
export class ParentService {
    constructor(
        @InjectModel(Parent.name) private parentModel:Model<ParentDocument>,
        private readonly mailer:MailerService,
        private readonly jwtService:JwtServiceCustom,
        private readonly childService:ChildService,
        private readonly walletService:WalletService,
    ) {
    }

    async RegisterParent(dto:CreateParentDto){
        const parent = await this.parentModel.findOne({email:dto.email});
        if(parent){
            throw new BadRequestException("Email already exists in system. Reset your Password.")
        }
        const hashedpassword = await this.hashPassword(dto.password)
        const newParent = await this.parentModel.create({
            ...dto,
            password:hashedpassword,
        })
        const otp = await this.createOTP(dto.email)
        // await this.mailer.sendEmail(dto.email,"Verify Your Email",Template.OTP,{otp:otp})
        return {
          statusCode: 201,
          message:
            'User registered successfully. An OTP has been sent to your mail for verification.',
          data: { newParent,otp:otp },
        };

    }

    async verifyEmail(dto:VerifyOTPDto){
        const user = await this.parentModel.findOne({email:dto.email}).select("-password -otp");
        if(!user){
            throw new NotFoundException("Email does not exist in the system")
        }
        const verified = await this.verifyOTP(user.email,dto.otp)
        if(!verified){
            throw new BadRequestException("Invalid or expired OTP")
        }else{
            user.isEmailVerified = true;
            user.otp = undefined
            const wallet = await this.walletService.create(user._id as Types.ObjectId)
            user.wallet = wallet._id as Types.ObjectId
            await user.save()

            const payload = {
                id:user._id,
                email:user.email
            }
            const token = await this.jwtService.signToken(payload)
            return {
                statusCode: 200,
                message:"Email verified successfully",
                data:{
                    user:user,
                    token:token
                }
            }
        }
    }

    async ParentLogin(dto:LoginDto){
        try{
            const user = await this.parentModel.findOne({email:dto.email});
            if(!user){
                throw new BadRequestException("Email does not exist in the system")
            }
            const isPasswordValid = await bcrypt.compare(dto.password, user.password);
            if(!isPasswordValid){
                throw new BadRequestException("Incorrect password.")
            }
            if(!user.isEmailVerified){
                throw new BadRequestException("Email address is unverified. Please verify your email address")
            }
            const payload = { id: user._id, email: user.email };
            const token = await this.jwtService.signToken(payload);
            const safeUser = {
                id:user._id,
                email:user.email,
                isEmailVerified:user.isEmailVerified,
                firstName:user.firstName,
                lastName:user.lastName,
            }
            return {
                statusCode: 200,
                message:"Login successfully",
                data:{
                    user:safeUser,
                    token
                }
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async resendOTP(email:string){
        try{
            const user = await this.parentModel.findOne({email:email});
            if(!user){
                return {
                    statusCode:404,
                    message:"Email does not exist in the system",
                }
            }
            const otp = await this.createOTP(email);
            await this.mailer.sendEmail(email, "Verify Your Email", Template.OTP, {otp: otp})
            return {
                statusCode: 200,
                message:"OTP sent"
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async ForgotPassword(dto:ForgotPasswordDTO){
        try{
            const parent = await this.parentModel.findOne({email:dto.email});
            if(!parent){
                throw new BadRequestException("Email does not exist in the system")
            }
            const token = randomBytes(32).toString("hex")
            const expiry = new Date(Date.now() + 30 * 60 * 1000);
            parent.resetToken = token
            parent.resetTokenExpiresAt = expiry
            await parent.save()
            const reset_link = `${process.env.FRONTEND_URL}/auth?mode=reset&token=${token}`
            await this.mailer.sendEmail(parent.email,"Your Password Reset Link",Template.RESET_PASSWORD,{name:parent.firstName,expiryMinutes:"30",resetLink:reset_link})
            return {
                statusCode: 200,
                message:"Reset link has been sent to your email"
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async ResetPassword(dto:ResetTokenDTO){
        try{
            const parent = await this.parentModel.findOne({
                resetToken:dto.token,
                resetTokenExpiresAt:{$gt:new Date()}
            })
            if(!parent){
                throw new BadRequestException("Invalid or expired token")
            }
            const hashedPassword = await this.hashPassword(dto.newPassword)
            parent.password = hashedPassword

            parent.resetTokenExpiresAt = new Date();
            parent.resetToken = ""
            await parent.save()
            const safeUser = {
                id:parent.id,
                email:parent.email,
                isEmailVerified:parent.isEmailVerified,
                firstName:parent.firstName,
                lastName:parent.lastName,
            }
            return {
                statusCode: 200,
                message:"Password reset successfully",
                user:safeUser,
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async hashPassword(password:string){
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt)
        return hashedPassword;
    }

    async AddChild(dto:CreateChildDto,parent_id:string){
        try{
            const parent = await this.parentModel.findOne({
                _id: parent_id,
            })
            if (!parent) {
                throw new NotFoundException("Parent does not exist in the system")
            }
            const child = await this.childService.create(dto, parent_id)
            parent.children.push(child._id as Types.ObjectId)
            await parent.save()
            return {
                statusCode: 200,
                message: "Child added successfully",
                data: child
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }

    }

    async getAllChildren(parent_id:string){
        const parent = await this.parentModel.findOne({
            _id: parent_id,
        })
        if (!parent) {
            throw new NotFoundException("Parent does not exist in the system")
        }
        const children = await this.childService.getAll(parent_id)
        return {
            statusCode: 200,
            message:"Children retrived successfully",
            data: children
        }
    }

    async UpdateChild(dto:UpdateChildDto,childId:string, parent_id:string){
        try{
            const exists = await this.parentModel.exists({
                _id: parent_id,
                children: childId
            })
            if (!exists) {
                throw new NotFoundException("Child doesn't belong to this parent")
            }
            const child = await this.childService.update(dto, childId)
            return {
                statusCode: 200,
                message: "Child updated successfully",
                data: child
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }

    }

    async deleteChild(parentId:string, childId:string){
        try{
            const exists = await this.parentModel.exists({
                _id: parentId,
                children: childId
            })
            if (!exists) {
                throw new NotFoundException("Child doesn't belong to this parent")
            }
            const child = await this.childService.delete(childId)
            return {
                statusCode: 200,
                message: "Child deleted successfully",
                data: child
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async getWallet(parent_id:string){
        try{
            const parent = await this.parentModel.findOne({
                _id: parent_id,
            })
            if (!parent) throw new NotFoundException("Parent does not exist in the system")
            const wallet = await this.walletService.getWallet(parent._id as Types.ObjectId)
            return {
                statusCode: 200,
                message: "Wallet retrieved successfully",
                data: wallet
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }

    async fundWallet(parent_id:string, amount:number){
        try{
            const parent = await this.parentModel.findOne({
                _id: parent_id,
            })
            if (!parent) throw new NotFoundException("Parent does not exist in the system")
            const response = await this.walletService.fundWallet(parent._id as Types.ObjectId,parent.email,parent.firstName,amount)
            return {
                status: 200,
                message:"Funding Link generated",
                data: response
            }
        }catch(err){
            throw new InternalServerErrorException(err.message)
        }
    }


    async createOTP(email:string){
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        try{
            await this.parentModel.findOneAndUpdate({email: email}, {
                otp: {
                    code: otp,
                    expiresAt: new Date(Date.now() + 5 * 60 * 1000)
                }
            })
            return otp
        }catch(err){
            throw err.message
        }

    }

    async verifyOTP(email:string, otp:string){
        const user = await this.parentModel.findOne({email:email});
        if(!user){
            return false
        }
        if(user.otp?.code === otp && user.otp?.expiresAt > new Date()){
            return true
        }
        else{
            return false
        }
    }

    async getParentbyID(parent_id:string){
      try{
        const parent = this.parentModel.findById(parent_id)
        return parent
      }catch(err){
        throw new InternalServerErrorException(err.message)
      }
    }
}
