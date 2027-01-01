import {calc,type Profile} from '../meta'
import {income,milliMinute,minuteRate,timeGold} from './economy'
import {bonus} from './training'
export const incomeRate=(s:Profile)=>1+(bonus(2,s.up[2])+(calc(s,s.run.pilot).gold||0))/100
export const goldPerMinute=(s:Profile)=>minuteRate(s.run.best,incomeRate(s))
export const timeValue=(s:Profile,seconds:number)=>timeGold(milliMinute(s.run.best,incomeRate(s)),seconds)
export const hourly=(s:Profile)=>timeValue(s,Math.round(3600*income.awayRate))
