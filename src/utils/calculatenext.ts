import {Frequency} from "../child/child.schema";

export function calculateNextPay(frequency: Frequency): Date {
    const now = new Date();
    const nextPay = new Date(now);

    switch (frequency) {
        case Frequency.BIWEEKLY:
            nextPay.setMonth(now.getDate() + 14);
            break;

        case Frequency.DAILY:
            nextPay.setDate(now.getDate() + 1);
            break;

        case Frequency.WEEKLY:
            nextPay.setDate(now.getDate() + 7);
            break;

        case Frequency.MONTHLY:
            nextPay.setMonth(now.getMonth() + 1);
            break;


        default:
            throw new Error(`Unknown frequency: ${frequency}`);
    }

    return nextPay;
}
