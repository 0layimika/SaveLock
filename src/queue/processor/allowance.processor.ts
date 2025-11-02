import {Injectable, Logger, OnModuleInit} from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { redisClient } from 'src/config/redis.provider';
import {scheduled} from "rxjs";
import {ChildService} from "../../child/child.service";

@Injectable()
export class AllowanceProcessor implements OnModuleInit {
    private queue: Queue;
    private readonly logger = new Logger(AllowanceProcessor.name);
    constructor(private readonly childService:ChildService) {
    }

    async onModuleInit() {
        this.queue = new Queue('allowance', {
            connection: {
                url: process.env.REDIS_URL || 'redis://localhost:6379',
            },
        });

        new Worker('allowance', async (job) => {
            this.logger.log('Running scheduled allowance processing...');
            await this.childService.payAllowance()
        }, {
            connection: {
                url: process.env.REDIS_URL || 'redis://localhost:6379',
            },
        });

        await this.queue.add(
            "process-allowance",
            {
                message: `Processing allowance due allowances`,
            },
            {
                repeat: {pattern : "0 0 * * *"},
                // repeat: { pattern: "*/1 * * * *" },
                jobId:"daily-allowance-payout",
                removeOnComplete: true
            }
        )
        console.log("scheduled allowances to process every midnight")
    }

    async addJob(data: any) {
        const existing = await this.queue.getRepeatableJobs();
        if (!existing.some(j => j.id === 'daily-allowance-payout')) {
            await this.queue.add(
                "process-allowance",
                { message: "Processing allowance due allowances" },
                {
                    repeat: { pattern: "0 0 * * *" },
                    jobId: "daily-allowance-payout",
                    removeOnComplete: true
                }
            );
            this.logger.log("✅ Scheduled allowances to process every midnight");
        } else {
            this.logger.log("⏩ Allowance schedule already exists");
        }
    }
}
