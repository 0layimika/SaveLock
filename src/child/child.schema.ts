import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

export enum Frequency {
    DAILY = "daily",
    WEEKLY = "weekly",
    BIWEEKLY = "biweekly",
    MONTHLY = "monthly",
}

@Schema({ timestamps: true })
export class Child {
    @Prop({ required: true })
    name: string;

    @Prop({
        required: true,
        type: {
            number: String,
            code: String,
            name: String,
        },
    })
    account_details: {
        number: string;
        code: string;
        name: string;
    };

    @Prop({ required: true, type: Date })
    startAt: Date;

    @Prop({ required: true, type: Date })
    nextPay: Date;

    @Prop({ required: true, enum: Frequency })
    frequency: Frequency;

    @Prop({ required: true })
    amount: number;

    @Prop({ required: true, type: Types.ObjectId, ref: "Parent" })
    parent_id: Types.ObjectId;
}

export type ChildDocument = Child & Document;
export const ChildSchema = SchemaFactory.createForClass(Child);
