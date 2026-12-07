import { AfterViewInit, Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import type { Fixture } from '../../../../core/models/league.models';
import { LeagueStateService } from '../../../../core/services/league-state';
import { inject } from '@angular/core';

@Component({ selector:'app-fixtures-table', standalone:true, imports:[CommonModule,DatePipe,DecimalPipe,MatTableModule,MatSortModule,MatPaginatorModule], templateUrl:'./fixtures-table.html', styleUrl:'./fixtures-table.scss' })
export class FixturesTable implements AfterViewInit, OnChanges {
  @Input() fixtures: Fixture[] = [];
  readonly state = inject(LeagueStateService);
  readonly columns = ['round','home','away','date','venue','time','distance','status'];
  readonly dataSource = new MatTableDataSource<Fixture>([]);
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  ngOnChanges(changes: SimpleChanges): void { if (changes['fixtures']) { this.dataSource.data = this.fixtures; if (this.paginator) this.paginator.firstPage(); } }
  ngAfterViewInit(): void { this.dataSource.sort = this.sort; this.dataSource.paginator = this.paginator; this.dataSource.sortingDataAccessor = (row, column) => { const a=row.assignment; switch(column){case 'round':return row.roundNumber;case 'home':return this.teamName(row.homeTeamId);case 'away':return this.teamName(row.awayTeamId);case 'date':return a?.date ?? '';case 'venue':return this.venueName(a?.venueId);case 'time':return a?.startTime ?? '';case 'distance':return row.travelDistanceKm;case 'status':return row.status;default:return '';}}; }
  teamName(id:string):string{return this.state.teams().find(t=>t.id===id)?.name ?? 'Unknown team';}
  venueName(id?:string):string{return this.state.venues().find(v=>v.id===id)?.name ?? 'Unassigned';}
}
