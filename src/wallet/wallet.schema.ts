import {Prop, Schema, SchemaFactory} from "@nestjs/mongoose";
import {Types} from "mongoose";
import {v4 as uuidv4} from "uuid";
import {Parent} from "../parent/parent.schema";
export enum Status{
    PENDING = "pending",
    COMPLETED = "success",
    FAILED = "failed"
}
@Schema()
class AllowanceRecord {
    @Prop({type:String, default:uuidv4})
    id: string;

    @Prop({ type:String, required: true })
    child: string;

    @Prop({ type: Number, required: true })
    amount: number;

    @Prop({ type: Date, default: Date.now })
    date: Date;

    @Prop({ type: String })
    note?: string;

    @Prop({ type: String, enum: ['auto', 'manual'], required: true })
    type: 'auto'|'manual'

    @Prop({ type: String, required: true, enum:Status })
    status: Status;
}
@Schema()
class TransactionRecord {

    @Prop({ type: String, enum: ['credit', 'debit'], required: true })
    type: 'credit' | 'debit';

    @Prop({ type: Number, required: true })
    amount: number;

    @Prop({ type: String })
    description?: string;

    @Prop({ type: Date, default: Date.now })
    date: Date;

    @Prop({ type: String })
    reference?: string;

    @Prop({ type: String, required: true, enum:Status })
    status: Status;
}
@Schema({ timestamps: true })
export class Wallet {
    @Prop({ type: Types.ObjectId, ref: 'Parent', required: true, unique: true })
    parent: Types.ObjectId;

    @Prop({ type: Number, default: 0 })
    balance: number;

    @Prop({ type: [AllowanceRecord], default: [] })
    allowanceHistory: AllowanceRecord[]

    @Prop({ type: [TransactionRecord], default: [] })
    history: TransactionRecord[];
}

export type WalletDocument = Wallet & Document & {
    parent?: Types.ObjectId | Parent;
};;
export const WalletSchema = SchemaFactory.createForClass(Wallet);