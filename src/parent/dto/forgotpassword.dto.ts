import {IsEmail, IsNotEmpty, IsString} from "class-validator";

export class ForgotPasswordDTO {
    @IsNotEmpty()
    @IsEmail()
    email: string;
}

export class ResetTokenDTO {
    @IsNotEmpty()
    @IsString()
    token: string;

    @IsNotEmpty()
    @IsString()
    newPassword: string;
}