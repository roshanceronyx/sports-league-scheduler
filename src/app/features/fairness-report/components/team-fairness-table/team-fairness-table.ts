import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { LeagueStateService } from '../../../../core/services/league-state';
@Component({selector:'app-team-fairness-table',standalone:true,imports:[CommonModule,DecimalPipe,MatTableModule],templateUrl:'./team-fairness-table.html',styleUrl:'./team-fairness-table.scss'})
export class TeamFairnessTable {readonly state=inject(LeagueStateService);readonly columns=['team','matches','home','away','totalTravel','averageTravel','rest','score'];}
