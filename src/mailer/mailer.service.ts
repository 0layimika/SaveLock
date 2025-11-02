import {Injectable, InternalServerErrorException} from '@nestjs/common';
import {Resend} from "resend";
import * as path from "node:path";
import * as fs from "node:fs";
export enum Template{
    RESET_PASSWORD = "reset_password.html",
    OTP = 'otp.html',
    ALLOWANCE_DISBURSED = 'allowance-disbursed.html',
}
@Injectable()
export class MailerService {
    private resend: Resend;
    constructor() {
        this.resend = new Resend(process.env.RESEND_API_KEY)
    }
    private loadTemplate(templateName: Template, variables?: Record<string, string>): string {
        const filePath = path.join(__dirname,"..","..","src","mailer","templates",templateName)
        let html = fs.readFileSync(filePath, 'utf8');

        // replace placeholders like {{name}} or {{amount}}
        if (variables) {
            for (const [key, value] of Object.entries(variables)) {
                html = html.replace(new RegExp(`{{${key}}}`, 'g'), value);
            }
        }

        return html;
    }
    async sendEmail(to:string, subject:string, template:Template, variables?: Record<string, string>) {
        try{
            const html = this.loadTemplate(template, variables);
            const {data, error} = await this.resend.emails.send({
                from: "Kids Payroll <onboarding@resend.dev>",
                to: "divydafrica@gmail.com",
                subject,
                html
            })
            if(error){
                console.error("Error sending email", error)
                throw error
            }
        }catch(err){
            throw new InternalServerErrorException("Error sending email");
        }
    }
}
