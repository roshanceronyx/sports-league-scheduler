import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { LeagueStateService } from '../../../../core/services/league-state';

@Component({selector:'app-fixtures-calendar',standalone:true,imports:[CommonModule,DatePipe],templateUrl:'./fixtures-calendar.html',styleUrl:'./fixtures-calendar.scss'})
export class FixturesCalendar {
 readonly state=inject(LeagueStateService);
 readonly days=computed(()=>{const fixtures=this.state.fixtures().filter(f=>f.assignment&&f.status!=='CANCELLED');const groups=new Map<string,typeof fixtures>();for(const f of fixtures){const key=f.assignment!.date;groups.set(key,[...(groups.get(key)??[]),f]);}return [...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([date,matches])=>({date,matches:[...matches].sort((a,b)=>a.assignment!.startTime.localeCompare(b.assignment!.startTime))}));});
 team(id:string):string{return this.state.teams().find(t=>t.id===id)?.name??'Unknown team';} venue(id:string):string{return this.state.venues().find(v=>v.id===id)?.name??'Venue unavailable';} slotName(id:string):string{return this.state.timeSlots().find(s=>s.id===id)?.name??'';}
}
