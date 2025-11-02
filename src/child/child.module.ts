import { Module } from '@nestjs/common';
import { ChildService } from './child.service';
import { ChildController } from './child.controller';
import {MongooseModule} from "@nestjs/mongoose";
import {Child,ChildSchema} from "./child.schema";
import {WalletModule} from "../wallet/wallet.module";

@Module({
  imports:[MongooseModule.forFeature([{ name: Child.name , schema: ChildSchema }]),WalletModule],
  providers: [ChildService],
  controllers: [ChildController],
  exports: [ChildService]
})
export class ChildModule {}
