import {Controller, Get, Post} from '@nestjs/common';
import {PaymentService} from "./payment.service";

@Controller('payment')
export class PaymentController {
    constructor(private readonly paymentService: PaymentService) {}

    @Get("banks")
    async getBank() {
        return await this.paymentService.getAllBanks()
    }
}
