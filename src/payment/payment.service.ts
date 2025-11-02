import {Injectable, InternalServerErrorException} from '@nestjs/common';
import axios from "axios";
import {redisClient} from "../config/redis.provider";
import {v4 as uuidv4} from "uuid";

@Injectable()
export class PaymentService {
    private baseURL: string
    private apiKey: string
    private redirectUrl: string
    private notif: string
    constructor() {
        this.baseURL = "https://api.xoropay.com"
        this.apiKey = process.env.XORO_SECRET_KEY||""
        this.redirectUrl= process.env.REDIRECT_URL ||"http://localhost:8080/dashboard"
        this.notif = process.env.NOTIF_URL ||"https://6c1ba6db3892.ngrok-free.app/api/v1/wallet/webhook",
    }
    async getAllBanks(){
        try{
            const cached = await redisClient.get("banks")

            if(cached){
                return {
                    statusCode: 200,
                    message: "All banks retrieved",
                    data: JSON.parse(cached)
                }
            }
            const url = `${this.baseURL}/banks`
            const response = await axios.get(url, {
                headers: {
                    Authorization: `${this.apiKey}`
                }
            });
            await redisClient.set("banks", JSON.stringify(response.data), { EX: 60 * 60 * 24 });
            return {
                statusCode: response.status,
                message: "All banks retrieved",
                data: response.data
            }
        }catch(error){
            throw new InternalServerErrorException(error.message)
        }
    }


    async payOut(account:string, code: string, amount:number, email:string, name:string,walletId:string,reference:string){
        const url = `${this.baseURL}/api/v1/payout`
        const payload = {
            amount:amount,
            currency:"NGN",
            reference:reference,
            customer:{
                email:email,
                name:name,
            },
            destination:{
                bank_code:code,
                account_number:account
            },
            narration:"Allowance Payment",
            metadata:{
                walletId:walletId
            }

        }
        try {
            const response = await axios.post(url, payload, {
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                    "Content-Type": "application/json",
                },
            });

            console.log("✅ Payout response:", response.data);
            return response;
        } catch (error: any) {
            if (error.response) {
                console.error("❌ Payout failed:", error.response.status, error.response.data);
            } else {
                console.error("❌ Payout request error:", error.message);
            }
            throw error; // rethrow so triggerPayout knows it failed
        }

    }

    async payIn(email:string,name:string,walletId:string,amount:number){
        const payload = JSON.stringify({
            customer:{
                email:email,
                name:name
            },
            amount:amount,
            currency:"NGN",
            reference: uuidv4(),
            processor:"kora",
            notification_url:`${this.notif}`,
            redirect_url:`${this.redirectUrl}`,
            metadata:{
                walletId:walletId,
            }
        })
        try{
            const response = await axios.post(`${this.baseURL}/api/v1/initiate`, payload, {
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                    "Content-Type": "application/json",
                }
            })
            console.log("✅ Funding response:", response.data);
            return response;
        }catch(error){
            if (error.response) {
                console.error("❌ Funding failed:", error.response.status, error.response.data);
            } else {
                console.error("❌ Funding request error:", error.message);
            }
            throw error; // rethrow so triggerPayout knows it failed
        }

    }

}
