import {forwardRef, Module} from '@nestjs/common';
import { WalletService } from './wallet.service';
import {MongooseModule} from "@nestjs/mongoose";
import {Wallet, WalletSchema} from "./wallet.schema";
import {ChildModule} from "../child/child.module";
import {PaymentModule} from "../payment/payment.module";
import { WalletController } from './wallet.controller';

@Module({
  providers: [WalletService],
  imports: [MongooseModule.forFeature([{ name: Wallet.name, schema: WalletSchema }]),forwardRef(() => ChildModule),PaymentModule],
  exports:[WalletService],
  controllers: [WalletController],
})
export class WalletModule {}
