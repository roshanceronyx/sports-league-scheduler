import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import type { Fixture, FixtureFilters } from '../../../core/models/league.models';
import { LeagueStateService } from '../../../core/services/league-state';
import { FixtureFilters as FixtureFiltersComponent } from '../components/fixture-filters/fixture-filters';
import { FixturesTable } from '../components/fixtures-table/fixtures-table';

@Component({ selector:'app-fixtures-page', standalone:true, imports:[CommonModule,FormsModule,MatButtonModule,MatFormFieldModule,MatIconModule,MatInputModule,FixtureFiltersComponent,FixturesTable], templateUrl:'./fixtures-page.html', styleUrl:'./fixtures-page.scss' })
export class FixturesPage {
 readonly state=inject(LeagueStateService); readonly search=signal(''); readonly filters=signal<FixtureFilters>({teamId:null,venueId:null,dateId:null,roundNumber:null,status:'ALL'});
 readonly filteredFixtures=computed(()=>{const f=this.filters(), q=this.search().trim().toLowerCase();return this.state.fixtures().filter(x=>{const a=x.assignment;const teamOk=!f.teamId||x.homeTeamId===f.teamId||x.awayTeamId===f.teamId;const venueOk=!f.venueId||a?.venueId===f.venueId;const dateOk=!f.dateId||a?.dateId===f.dateId;const roundOk=f.roundNumber===null||x.roundNumber===f.roundNumber;const statusOk=f.status==='ALL'||x.status===f.status;const home=this.teamName(x.homeTeamId).toLowerCase(),away=this.teamName(x.awayTeamId).toLowerCase(),venue=this.venueName(a?.venueId).toLowerCase();const searchOk=!q||[home,away,venue,a?.date??'',String(x.roundNumber),x.status].some(v=>v.toLowerCase().includes(q));return teamOk&&venueOk&&dateOk&&roundOk&&statusOk&&searchOk;});});
 teamName(id:string):string{return this.state.teams().find(t=>t.id===id)?.name??'Unknown team';} venueName(id?:string):string{return this.state.venues().find(v=>v.id===id)?.name??'Unassigned';}
 exportCsv():void{const rows=this.filteredFixtures();if(!rows.length)return;const headers=['Round','Home Team','Away Team','Date','Venue','Time Slot','Status','Travel Distance (km)'];const quote=(v:unknown)=>`"${String(v??'').replace(/"/g,'""')}"`;const lines=[headers.map(quote).join(','),...rows.map(f=>{const a=f.assignment;const slot=this.state.timeSlots().find(s=>s.id===a?.slotId);return [f.roundNumber,this.teamName(f.homeTeamId),this.teamName(f.awayTeamId),a?.date??'',this.venueName(a?.venueId),slot?.name??(a?`${a.startTime}-${a.endTime}`:''),f.status,f.travelDistanceKm.toFixed(2)].map(quote).join(',');})];const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='league-fixtures.csv';link.click();URL.revokeObjectURL(url);}
}
