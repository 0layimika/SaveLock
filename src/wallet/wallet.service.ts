import {BadRequestException, Injectable, InternalServerErrorException, NotFoundException} from '@nestjs/common';
import {InjectModel} from "@nestjs/mongoose";
import {Status, Wallet, WalletDocument} from "./wallet.schema";
import {Model, Types} from "mongoose";
import {PaymentService} from "../payment/payment.service";
import {Parent} from "../parent/parent.schema";
import * as crypto from "crypto"
import {v4 as uuidv4} from "uuid"

@Injectable()
export class WalletService {
    private secret_key: string;
    constructor(@InjectModel(Wallet.name) private walletModel: Model<WalletDocument>,
                private readonly paymentService: PaymentService,

    ) {
        this.secret_key = process.env.XORO_SECRET_KEY||"";
    }

    async create(parentId: Types.ObjectId){
        const existing = await this.walletModel.findOne({
            parent:parentId
        })
        if(existing) throw new BadRequestException("Parent already has a wallet")
        const wallet = await this.walletModel.create({ parent: parentId });
        return wallet;
    }

    async getWallet(parentId: Types.ObjectId){
        const wallet = await this.walletModel.findOne({
            parent:parentId
        })
        if(!wallet) throw new NotFoundException("Wallet not found for wallet")
        return wallet;
    }

    async triggerPayout(parentId: Types.ObjectId|string,account_details:{number:string, code:string, name:string},amount:number){
        const wallet = await this.walletModel.findOne({
            parent:new Types.ObjectId(parentId)
        }).populate("parent").exec()
        if (!wallet) throw new NotFoundException("Wallet not found for parent")
        if (amount > wallet.balance){
            throw new BadRequestException("Insufficient balance")
        }
        const reference = uuidv4()
        const parent = wallet.parent as Parent
        const walletId = wallet._id.toString()
        const response = await this.paymentService.payOut(account_details.number,account_details.code,amount,parent.email,parent.firstName,walletId,reference)
        if(response.status===200){
            await this.createTransactionHistory(wallet._id,{type:"debit",amount:amount,description:"Allowance Payout",reference:reference,status:Status.COMPLETED})
            return true
        }
        return false
    }

    async verifyWebhookSignature(payload, signature) {
      console.log("secret_kay:",this.secret_key)
        const expectedSignature = crypto
            .createHmac('sha256', this.secret_key)
            .update(payload,'utf8')
            .digest('base64');
        console.log(`signature: ${signature}, expectedSignature: ${expectedSignature}`);

        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(expectedSignature)
        );
    }

  // async verifyWebhookSignature(payload: string, signature: string) {
  //   const expectedSignature = crypto
  //     .createHmac('sha256', this.secret_key)
  //     .update(payload)
  //     .digest('base64'); // 👈 IMPORTANT
  //
  //   console.log(expectedSignature, signature);
  //   const sigBuffer = Buffer.from(signature, 'base64');
  //   const expectedBuffer = Buffer.from(expectedSignature, 'base64');
  //
  //   if (sigBuffer.length !== expectedBuffer.length) {
  //     return false; // avoid throwing error
  //   }
  //
  //   return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
  // }


    async createTransactionHistory(walletId: Types.ObjectId, historyData:{type:"credit"|"debit",amount:number,description?:string,reference:string,status: Status}){
        try{
            const wallet = await this.walletModel.findOne({
                _id:walletId,
            })
            if(!wallet) throw new NotFoundException("Wallet not found")
            const existingRef = wallet.history.find(
                (h) => h.reference === historyData.reference
            );
            if (existingRef) {
              console.log(existingRef)
                return {
                    success: false,
                    message: "Duplicate transaction reference",
                };
            }
            const data = {
                type:historyData.type,
                amount:historyData.amount,
                description:historyData.description,
                reference:historyData.reference,
                status:historyData.status,
                date:new Date(),
            }
            if(historyData.type === "credit"){
                wallet.balance += historyData.amount;
                data.status =Status.COMPLETED
            }else if (historyData.type === "debit" && wallet.balance >= historyData.amount){
                wallet.balance -= historyData.amount;
                data.status =Status.COMPLETED
            }else{
                data.status =Status.FAILED
            }
            wallet.history.push(data)
            await wallet.save()
            return {
                success:true,
                message:"Transaction created",
                data:wallet
            }
        }catch(err){
            throw new InternalServerErrorException(err.message);
        }
    }

    async fundWallet(userId:Types.ObjectId,email:string, name:string, amount:number){
        const wallet = await this.walletModel.findOne({
            parent:userId
        })
        if(!wallet) throw new NotFoundException("Wallet not found")
        const walletId = wallet._id.toString()
        const response = await this.paymentService.payIn(email,name,walletId,amount)
        if(response.status===200){
            return response.data
        }
    }
}
