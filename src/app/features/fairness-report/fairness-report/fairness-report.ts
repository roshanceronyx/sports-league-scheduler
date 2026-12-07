import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { LeagueStateService } from '../../../core/services/league-state';
import { FairnessChart } from '../components/fairness-chart/fairness-chart';
import { TeamFairnessTable } from '../components/team-fairness-table/team-fairness-table';
@Component({selector:'app-fairness-report',standalone:true,imports:[CommonModule,DecimalPipe,DatePipe,FairnessChart,TeamFairnessTable],templateUrl:'./fairness-report.html',styleUrl:'./fairness-report.scss'})
export class FairnessReport {
 readonly state=inject(LeagueStateService);
 teamNames(ids:string[]):string{return ids.map(id=>this.state.teams().find(t=>t.id===id)?.name??id).join(', ')||'—';}
 fixtureNames(ids:string[]):string{return ids.map(id=>{const f=this.state.fixtures().find(x=>x.id===id);if(!f)return id;const h=this.state.teams().find(t=>t.id===f.homeTeamId)?.shortName??f.homeTeamId;const a=this.state.teams().find(t=>t.id===f.awayTeamId)?.shortName??f.awayTeamId;return `${h} vs ${a}`;}).join('; ')||'—';}
 categoryLabel(category:string):string{return category.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());}
}
