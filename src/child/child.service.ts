import { forwardRef, Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import {InjectModel} from "@nestjs/mongoose";
import {Child, ChildDocument} from "./child.schema";
import {Model} from "mongoose";
import {CreateChildDto, UpdateChildDto} from "./dto/createchild.dto";
import {WalletService} from "../wallet/wallet.service";
import {calculateNextPay} from "../utils/calculatenext";
import { ParentService } from '../parent/parent.service';

@Injectable()
export class ChildService {
    constructor(@InjectModel(Child.name) private childModel:Model<ChildDocument>,
                private readonly walletService: WalletService,
                @Inject(forwardRef(() => ParentService))
                private readonly parentService: ParentService,) {
    }

    async create(dto: CreateChildDto, parent_id: string) {
      const parent = await this.parentService.getParentbyID(parent_id);
      if (!parent) {
        throw new InternalServerErrorException("Parent not found");
      }
        const child = await this.childModel.create({
            account_details: {
                number: dto.number,
                name: dto.account_name,
                code: dto.code,
            },
            ...dto,
            parent_id,
            nextPay: dto.startAt,
        });
        if(new Date(dto.startAt) <= new Date()) {
          const paid = await this.walletService.triggerPayout(parent_id,{number:dto.number,code:dto.code,name:dto.account_name},dto.amount)
          if(paid){
            child.nextPay=calculateNextPay(child.frequency)
            child.save()
          }
        }
        return child;
    }

    async getAll(parent_id:string){
        const children = await this.childModel.find({
            parent_id: parent_id,
        })
        return children;
    }

    async update(dto:UpdateChildDto, childId:string){
        const {number, code, account_name, ...rest} = dto
        const updateData : any = {...rest}
        if (number || code || account_name) {
            updateData.account_details = {};
            if (number) updateData.account_details.number = number;
            if (code) updateData.account_details.code = code;
            if (account_name) updateData.account_details.name = account_name;
        }
        const child = await this.childModel.findOneAndUpdate(
            {_id: childId},
            {
                $set:updateData
            },
            {new: true, runValidators:true}
        )
        if(!child){
            throw new NotFoundException("Child not found.");
        }
        return child
    }

    async delete(childId:string){
        const child = await this.childModel.deleteOne({_id: childId})
        if(!child){
            throw new NotFoundException("Child not found.");
        }
        return child
    }

    async payAllowance(){
        const due_allowance = await this.childModel.find({
            nextPay:{$lte:new Date()}
        })
        const results = await Promise.allSettled(
            due_allowance.map(async (child) => {
                try {
                    await this.walletService.triggerPayout(child.parent_id, child.account_details, child.amount);
                    child.nextPay = calculateNextPay(child.frequency);
                    await child.save();
                    console.log(`✅ Allowance processed for ${child.name}`);
                } catch (err) {
                    console.error(`❌ Failed to process allowance for ${child.name}:`, err.message);
                }
            }),
        );

        console.log(`Allowance processing complete. ${results.length} total processed.`);
    }
}
