import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtServiceCustom } from './jwt.service';
import { ConfigModule, ConfigService } from '@nestjs/config';


@Module({
    imports: [
        JwtModule.registerAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                secret: configService.get<string>('JWT_SECRET')||"",
                signOptions: { expiresIn: '1d' },
            }),
            inject: [ConfigService],
        }),
    ],
    providers: [JwtServiceCustom],
    exports: [JwtServiceCustom],
})
export class JwtServiceModule {}
