import { forwardRef, Module } from '@nestjs/common';
import { ParentService } from './parent.service';
import { ParentController } from './parent.controller';
import {MongooseModule} from "@nestjs/mongoose";
import {Parent, ParentSchema} from "./parent.schema";
import {MailerModule} from "../mailer/mailer.module";
import {JwtServiceModule} from "../jwt/jwt.module";
import {ChildModule} from "../child/child.module";
import {AuthModule} from "../auth/auth.module";
import {WalletModule} from "../wallet/wallet.module";

@Module({
  imports: [MongooseModule.forFeature([{ name: Parent.name, schema: ParentSchema }]),MailerModule, JwtServiceModule, forwardRef(()=>ChildModule), AuthModule, WalletModule],
  providers: [ParentService],
  controllers: [ParentController],
  exports: [ParentService],
})
export class ParentModule {}
