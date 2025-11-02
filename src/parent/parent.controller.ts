import {Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards} from '@nestjs/common';
import {ParentService} from "./parent.service";
import {CreateParentDto, LoginDto, VerifyOTPDto} from "./dto/createparent.dto";
import {ForgotPasswordDTO, ResetTokenDTO} from "./dto/forgotpassword.dto";
import {JwtAuthGuard} from "../auth/jwt.guard";
import {CreateChildDto, UpdateChildDto} from "../child/dto/createchild.dto";

@Controller('parent')
export class ParentController {
    constructor(private readonly parentService: ParentService){}

    @Post("register")
    async RegisterParent(@Body() dto:CreateParentDto){
        return this.parentService.RegisterParent(dto)
    }

    @Post("resend-otp")
    async ResendOTP(@Body("email") email:string){
        return this.parentService.resendOTP(email)
    }

    @Post("verify-email")
    async VerifyEmail(@Body() dto:VerifyOTPDto){
        return this.parentService.verifyEmail(dto)
    }

    @Post("login")
    async Login(@Body() dto:LoginDto){
        return await this.parentService.ParentLogin(dto)
    }

    @Post("forgot-password")
    async ForgotPassword(@Body() dto:ForgotPasswordDTO){
        return await this.parentService.ForgotPassword(dto)
    }

    @Patch("reset-password")
    async ResetPassword(@Body() dto:ResetTokenDTO){
        return await this.parentService.ResetPassword(dto)
    }

    @UseGuards(JwtAuthGuard)
    @Get("children")
    async getAllChildren(@Req() req){
        const parentId = req.user.userId
        return await this.parentService.getAllChildren(parentId)
    }

    @UseGuards(JwtAuthGuard)
    @Post('add-child')
    async AddChild(@Req() req, @Body() dto:CreateChildDto){
        return await this.parentService.AddChild(dto,req.user.userId)
    }

    @UseGuards(JwtAuthGuard)
    @Patch("child/:id/update")
    async UpdateChild(@Req() req, @Body() dto:UpdateChildDto, @Param('id') id:string){
        return await this.parentService.UpdateChild(dto,id,req.user.userId)
    }

    @UseGuards(JwtAuthGuard)
    @Delete("child/:id/delete")
    async DeleteChild(@Req() req, @Param('id') id:string){
        return await this.parentService.deleteChild(req.user.userId,id)
    }

    @UseGuards(JwtAuthGuard)
    @Get("wallet")
    async getWallet(@Req() req){
        return await this.parentService.getWallet(req.user.userId)
    }

    @UseGuards(JwtAuthGuard)
    @Post("wallet")
    async fundWallet(@Req() req, @Body("amount") amount:number){
        if(!amount || amount < 1000){
            return {
                status:400,
                message:"You cannot fund less than 1000"
            }
        }
        return await this.parentService.fundWallet(req.user.userId,amount)
    }
}
