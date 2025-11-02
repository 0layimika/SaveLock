import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Child } from "../child/child.schema";
import { Document, Types } from "mongoose";

@Schema()
class Otp {
    @Prop()
    code: string;

    @Prop()
    expiresAt: Date;

    @Prop({ default: Date.now })
    createdAt: Date;
}

@Schema({ timestamps: true })
export class Parent {
    @Prop({ required: true })
    firstName: string;

    @Prop({ required: true })
    lastName: string;

    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    email: string;

    @Prop({ required: true })
    password: string;

    @Prop({ default: false })
    isEmailVerified: boolean;

    @Prop()
    resetToken?: string;

    @Prop()
    resetTokenExpiresAt?: Date;

    @Prop({ type: Otp })
    otp?: Otp;

    @Prop({ type: [{ type: Types.ObjectId, ref: "Child" }], default: [] })
    children: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: "Wallet" }], default: [] })
    wallet: Types.ObjectId;
}

export type ParentDocument = Parent & Document;
export const ParentSchema = SchemaFactory.createForClass(Parent);
