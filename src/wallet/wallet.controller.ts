import {Body, Controller, Headers, HttpCode, Post} from '@nestjs/common';
import {WalletService} from "./wallet.service";
import {Status} from "./wallet.schema";

@Controller('wallet')
export class WalletController {
    constructor(private walletService: WalletService){}

    @Post("webhook")
    @HttpCode(200)
    async webHook(@Body() payload:any, @Headers("x-xoropay-signature") signature:string){
        console.log("webhook hit")
        const verified = await this.walletService.verifyWebhookSignature(JSON.stringify(payload),signature)
        if (!verified) {
            console.warn('⚠️ Webhook signature verification failed');
            return { status: 'ignored' };
        }
        const {event, data} = payload
        switch (event){
            case "payment.successful":
                await this.walletService.createTransactionHistory(data.metadata.walletId,{type:"credit",amount:data.amount,reference:data.reference,status:Status.COMPLETED,description:"Wallet Funding"})
                break
            case "payment.failed":
                break
            case "payout.successful":
                await this.walletService.createTransactionHistory(data.metadata.walletId,{type:"debit",amount:data.amount,reference:data.reference,status:Status.COMPLETED,description:"Payout successful"})
                break
            case "payout.failed":
                break
            default:
                console.log("unknown event", event)

        }
    }

}
