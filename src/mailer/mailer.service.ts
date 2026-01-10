import {Injectable, InternalServerErrorException} from '@nestjs/common';
import {Resend} from "resend";
import * as path from "node:path";
import * as fs from "node:fs";
import * as nodemailer from 'nodemailer'
export enum Template{
    RESET_PASSWORD = "reset_password.html",
    OTP = 'otp.html',
    ALLOWANCE_DISBURSED = 'allowance-disbursed.html',
}
@Injectable()
export class MailerService {
    private transporter: nodemailer.Transporter;
    private resend: Resend;
    constructor() {
        this.transporter = nodemailer.createTransport({
            host:process.env.SMTP_HOST,
            port:Number(process.env.SMTP_PORT)||587,
            secure:false,
            auth:{
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        })
        this.resend = new Resend(process.env.RESEND_API_KEY)
    }
    private loadTemplate(templateName: Template, variables?: Record<string, string>): string {
        const filePath = path.join(process.cwd(), 'src', 'mailer', 'templates',templateName)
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
            // const {data, error} = await this.resend.emails.send({
            //     from: "Kids Payroll <onboarding@resend.dev>",
            //     to: "divydafrica@gmail.com",
            //     subject,
            //     html
            // })
            // if(error){
            //     console.error("Error sending email", error)
            //     throw error
            // }
            try {
                const info = await this.transporter.sendMail({
                    from: process.env.SMTP_FROM || `"SaveLock" <${process.env.SMTP_USER}>`,
                    to,
                    subject,
                    html,
                });
                console.log(`Successfully sent email: ${info.email}`);
            } catch (err) {
                console.error("SMTP error:", err);
            }
        }catch(err){
          console.error("SMTP error:", err);
            throw new InternalServerErrorException("Error sending email");
        }
    }
}
