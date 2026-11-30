// Sends Lean to 90 reminders as real push notifications (Vilnius time).
const webpush=require('web-push');
webpush.setVapidDetails('mailto:noreply@users.noreply.github.com',process.env.VAPID_PUBLIC,process.env.VAPID_PRIVATE);
const subs=JSON.parse(process.env.SUBS||'[]');const list=Array.isArray(subs)?subs:[subs];
// [time, title, body, days (0=Sun) or null=daily]
const EV=[
['08:35','Weigh in','Before food, after the toilet. Log it in Check-in.',null],
['08:45','Breakfast window is open','Until 09:30. 40 g+ protein. Vitamin D, omega-3, creatine 5 g.',null],
['10:00','Coffee time','30–60 min before the gym. Last coffee before 15:00.',[1,2,4,5,6]],
['10:00','Sunday check-in','Weekly average weight and waist in Check-in.',[0]],
['10:30','Gym + sauna','Lift, incline walk, sauna 15–20 min. Drink 0.5–1 L.',[1,2,4,5]],
['13:00','Lunch window is open','Until 14:00. Your biggest meal: 1 bag rice or grikiai, ½ chicken pack.',null],
['16:00','Snack time','Snack + a 10 min walk. Check your steps.',null],
['19:00','Dinner window is open','Until 20:00. Finish 2–3 h before bed, short walk after.',null],
['21:00','Evening protein','Skyr or varškė. Magnesium now.',null],
['21:30','Wind down','Dim lights, phone away, cool room. Sleep 22:00–23:00.',null],
];
const vil=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Vilnius',hour12:false,weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  return {day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),sec:(+p.hour%24)*3600+(+p.minute)*60+(+p.second)}};
const sec=t=>{const [h,m]=t.split(':');return h*3600+m*60};
async function send(title,body){for(const s of list){try{await webpush.sendNotification(s,JSON.stringify({title,body,url:'./#plan'}),{TTL:1800,urgency:'high'});console.log('sent',title)}catch(e){console.log('fail',title,e.statusCode,e.body)}}}
(async()=>{
  const mode=process.argv[2];
  if(mode==='test'){await send('Notifications are on','You will get your meal, gym and sleep reminders here.');return}
  // window by Vilnius clock: w1 < 13:30, w2 13:30–20:00, w3 >= 20:00
  const W={w1:[0,sec('13:30')],w2:[sec('13:30'),sec('20:00')],w3:[sec('20:00'),86400]}[mode];
  const {day}=vil();
  const todo=EV.filter(e=>(!e[3]||e[3].includes(day))&&sec(e[0])>=W[0]&&sec(e[0])<W[1]);
  for(const e of todo){const wait=sec(e[0])-vil().sec;
    if(wait<-20*60){console.log('skip late',e[1]);continue}
    if(wait>0){console.log('wait',Math.round(wait/60),'min for',e[1]);await new Promise(r=>setTimeout(r,wait*1000))}
    await send(e[1],e[2])}
})();
