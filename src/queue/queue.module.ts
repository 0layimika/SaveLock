import { Module } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { redisClient } from 'src/config/redis.provider';
import { AllowanceProcessor } from './processor/allowance.processor';
import {ChildModule} from "../child/child.module";

@Module({
    providers: [AllowanceProcessor],
    exports: [AllowanceProcessor],
    imports:[ChildModule]
})
export class QueueModule {
}