import {Module} from '@nestjs/common';
import {AppController} from './app.controller';
import {AppService} from './app.service';
import {ParentModule} from './parent/parent.module';
import {ChildModule} from './child/child.module';
import {ConfigModule} from "@nestjs/config";
import {MongooseModule} from "@nestjs/mongoose";
import { MailerModule } from './mailer/mailer.module';
import { JwtServiceModule } from './jwt/jwt.module';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { PaymentModule } from './payment/payment.module';
import {QueueModule} from "./queue/queue.module";

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        MongooseModule.forRoot(process.env.DB_URL||""),
        ParentModule,
        ChildModule,
        MailerModule,
        JwtServiceModule,
        AuthModule,
        WalletModule,
        PaymentModule,
        QueueModule
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {
}
