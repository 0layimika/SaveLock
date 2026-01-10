import { forwardRef, Module } from '@nestjs/common';
import { ChildService } from './child.service';
import { ChildController } from './child.controller';
import {MongooseModule} from "@nestjs/mongoose";
import {Child,ChildSchema} from "./child.schema";
import {WalletModule} from "../wallet/wallet.module";
import { ParentModule } from '../parent/parent.module';

@Module({
  imports:[MongooseModule.forFeature([{ name: Child.name , schema: ChildSchema }]),forwardRef(()=>WalletModule), forwardRef(()=>ParentModule)],
  providers: [ChildService],
  controllers: [ChildController],
  exports: [ChildService]
})
export class ChildModule {}
