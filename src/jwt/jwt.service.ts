import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtServiceCustom {
    constructor(private readonly jwtService: JwtService) {}

    signToken(payload: any): string {
        return this.jwtService.sign(payload);
    }

    verifyToken(token: string): any {
        return this.jwtService.verify(token);
    }

    decodeToken(token: string): any {
        return this.jwtService.decode(token);
    }
}
