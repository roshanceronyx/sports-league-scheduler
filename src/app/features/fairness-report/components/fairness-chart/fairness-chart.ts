import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { LeagueStateService } from '../../../../core/services/league-state';
@Component({selector:'app-fairness-chart',standalone:true,imports:[CommonModule],templateUrl:'./fairness-chart.html',styleUrl:'./fairness-chart.scss'})
export class FairnessChart {readonly state=inject(LeagueStateService);readonly metrics=this.state.fairnessMetrics;readonly scoreRows=[{label:'Home / away balance',key:'homeAwayBalanceScore'},{label:'Travel fairness',key:'travelFairnessScore'},{label:'Rest-day fairness',key:'restDayFairnessScore'},{label:'Resource utilization',key:'resourceUtilizationScore'}] as const;score(key:string):number{const m=this.metrics() as unknown as Record<string,number>|null;return m?.[key]??0;}}
