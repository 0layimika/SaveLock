import {IsDate, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsPositive, IsString} from "class-validator";
import {Frequency} from "../child.schema";
import {PartialType} from "@nestjs/mapped-types";

export class CreateChildDto{
    @IsString()
    @IsNotEmpty()
    name: string

    @IsString()
    @IsNotEmpty()
    number:string

    @IsString()
    @IsNotEmpty()
    code:string

    @IsString()
    @IsNotEmpty()
    account_name:string

    @IsDateString()
    @IsNotEmpty()
    startAt: string

    @IsString()
    @IsEnum(Frequency)
    frequency: Frequency

    @IsNumber()
    @IsPositive()
    @IsNotEmpty()
    amount:number
}

export class UpdateChildDto extends PartialType(CreateChildDto){}