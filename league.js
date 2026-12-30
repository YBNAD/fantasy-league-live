// Teams, starting lineups and matchups. Lineups are a copy taken from the league app.
const TEAMS={"1":["Lamar-A-Lago",2],"2":["Grandpa",7],"3":["Everyone’s Maw maw",9],"4":["Glitch McConnell",3],"5":["ORKM",1],"6":["LULU",4],"7":["Big Poppy",5],"8":["Bread",8],"9":["Blessed be thy lineup",6],"10":["Coach Meisner",10]};
const MATCHUPS=[[15,5,8,"Quarterfinal"],[15,6,7,"Quarterfinal"],[15,4,9,"Quarterfinal"],[15,1,2,"Quarterfinal"],[16,5,7,"Semifinal"],[16,4,1,"Semifinal"],[16,6,8,"Consolation"],[17,1,5,"Championship"],[17,4,7,"3rd place game"],[17,2,8,"Consolation"],[17,6,9,"Consolation"]];
// slot|player|team|position|feed id
const RAW={
1:`QB|Josh Allen|Buf|QB|3918298
RB|Kenneth Walker III|KC|RB|4567048
RB|Bhayshul Tuten|Jax|RB|4882093
WR|DeVonta Smith|Phi|WR|4241478
WR|Jameson Williams|Det|WR|4426388
TE|Kyle Pitts Sr.|Atl|TE|4360248
Flex|Matthew Golden|GB|WR|4701936
K|Ka'imi Fairbairn|Hou|K|2971573
DEF|Bills|Buf|DEF|`,
2:`QB|Caleb Williams|Chi|QB|4431611
RB|Bijan Robinson|Atl|RB|4430807
RB|Kyle Monangai|Chi|RB|4608686
WR|Luther Burden III|Chi|WR|4685278
WR|Rome Odunze|Chi|WR|4431299
TE|Isaiah Likely|NYG|TE|4361050
Flex|Tony Pollard|Ten|RB|3916148
K|Drew Stevens|Was|K|5081335
DEF|Bears|Chi|DEF|`,
3:`QB|Brock Purdy|SF|QB|4361741
RB|Aaron Jones Sr.|Min|RB|3042519
RB|Travis Etienne Jr.|NO|RB|4239996
WR|Tetairoa McMillan|Car|WR|4685472
WR|Chris Olave|NO|WR|4361370
TE|George Kittle|SF|TE|3040151
Flex|Saquon Barkley|Phi|RB|3929630
K|Jason Myers|Sea|K|2473037
DEF|Chiefs|KC|DEF|`,
4:`QB|Joe Burrow|Cin|QB|3915511
RB|Jahmyr Gibbs|Det|RB|4429795
RB|Derrick Henry|Bal|RB|3043078
WR|Malik Nabers|NYG|WR|4595348
WR|Elic Ayomanor|Ten|WR|4883647
TE|Brock Bowers|LV|TE|4432665
Flex|Josh Jacobs|GB|RB|4047365
K|Evan McPherson|Cin|K|4360234
DEF|Ravens|Bal|DEF|`,
5:`QB|Jordan Love|GB|QB|4036378
RB|Chuba Hubbard|Car|RB|4241416
RB|Christian McCaffrey|SF|RB|3117251
WR|CeeDee Lamb|Dal|WR|4241389
WR|George Pickens|Dal|WR|4426354
TE|Tyler Warren|Ind|TE|4431459
Flex|Blake Corum|LAR|RB|4429096
K|Tyler Bass|Buf|K|3917232
DEF|Browns|Cle|DEF|`,
6:`QB|Jared Goff|Det|QB|3046779
RB|Omarion Hampton|LAC|RB|4685382
RB|Jordan Mason|Min|RB|4360569
WR|Jaxon Smith-Njigba|Sea|WR|4430878
WR|DJ Moore|Buf|WR|3915416
TE|Trey McBride|Ari|TE|4361307
Flex|Jacory Croskey-Merritt|Was|RB|4575131
K|Matt Gay|LV|K|4249087
DEF|Buccaneers|TB|DEF|`,
7:`QB|Cam Ward|Ten|QB|4688380
RB|Ashton Jeanty|LV|RB|4890973
RB|Sean Tucker|TB|RB|4430871
WR|Christian Watson|GB|WR|4248528
WR|Pat Bryant|Den|WR|4600981
TE|Harold Fannin Jr.|Cle|TE|5083076
Flex|Ja'Marr Chase|Cin|WR|4362628
K|Cairo Santos|Chi|K|17427
DEF|Seahawks|Sea|DEF|`,
8:`QB|C.J. Stroud|Hou|QB|4432577
RB|Cam Skattebo|NYG|RB|4696981
RB|J.K. Dobbins|Jax|RB|4241985
WR|Courtland Sutton|Den|WR|3128429
WR|Justin Jefferson|Min|WR|4262921
TE|Travis Kelce|KC|TE|15847
Flex|RJ Harvey|Den|RB|4568490
K|Brandon Aubrey|Dal|K|3953687
DEF|Broncos|Den|DEF|`,
9:`QB|Bryce Young|Car|QB|4685720
RB|James Cook III|Buf|RB|4379399
RB|Jonathan Taylor|Ind|RB|4242335
WR|Tee Higgins|Cin|WR|4239993
WR|Nico Collins|Hou|WR|4258173
TE|T.J. Hockenson|Min|TE|4036133
Flex|Drake London|Atl|WR|4426502
K|Cam Little|Jax|K|4686361
DEF|Jets|NYJ|DEF|`,
10:`QB|Aaron Rodgers|Pit|QB|8439
RB|Kyren Williams|LAR|RB|4430737
RB|Kendre Miller|Dal|RB|4599739
WR|Zay Flowers|Bal|WR|4429615
WR|Amon-Ra St. Brown|Det|WR|4374302
TE|Pat Freiermuth|Pit|TE|4361411
Flex|TreVeyon Henderson|NE|RB|4432710
K|Will Reichard|Min|K|4567104
DEF|Patriots|NE|DEF|`};
const PLAYERS={},LINEUPS={};
for(const t in RAW)LINEUPS[t]=RAW[t].split("\n").map(r=>{const[s,n,m,p,id]=r.split("|"),k=p=="DEF"?"D-"+m:id;PLAYERS[k]=[n,m,p,id];return[s,k]});
