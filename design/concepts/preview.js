const params = new URLSearchParams(location.search)
const design = ['forest','sprint','paper'].includes(params.get('design')) ? params.get('design') : 'forest'
const forest = design==='forest', sprint = design==='sprint'
const $ = selector => document.querySelector(selector)
const svg = (paths,box=24) => `<svg width="${box}" height="${box}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
const arrow = svg('<path d="M4 12h16m-7-7 7 7-7 7"/>',19)
const marks = {
  forest:'<path fill="currentColor" stroke="none" d="M1 13C1 4 8 1 22 1c0 9-1 19-11 20C5 22 1 19 1 13Z"/><path stroke="var(--logo)" stroke-width="2.6" d="M7 15 16 7M11 12l9 10"/>',
  sprint:'<path stroke="none" fill="var(--accent)" fill-rule="evenodd" d="M6 2h18l-5 14h-6l6 6h-7l-3-3H0zm4 5-2 7h6l2-7z"/>',
  paper:'<path fill="currentColor" stroke="none" d="M2 2h20v17h-6v5l-6-5H2Z"/><path stroke="var(--logo)" stroke-width="3" d="m7 10 3 3 6-6"/>'
}
const concepts = {
  forest:{
    name:'Field Notes',links:['Practice','Mock tests','Quiz Studio'],cta:'Try a question',
    title:'Let curiosity<br><em>lead the way.</em>',
    description:'Start with a question from the world around you. Explore the science behind it, then try a new one on your own.',
    question:'Why do distant mountains look lighter?',
    answers:['Scattered light','Lower gravity'],key:0,
    reason:'Air scatters light into your line of sight. More distance means more scattered light and less contrast.',
    label:'Earth science',section:'Choose your path.',
    features:[['Topic practice','Follow one idea across subjects. A question about mountains can lead to a lesson on light.'],['Mock tests','Choose a full paper or a single section and review your reasoning after release.'],['Quiz Studio','Build a lesson around an observation and add an explanation for each answer.']]
  },
  sprint:{
    name:'Sprint',links:['Rapid Fire','Live exams','Game modes'],cta:'Try the round',
    title:'THINK<br> FAST<span>.</span>',
    description:'One question. Forty-five seconds. Work through a rapid-fire round, then take the time to check your method.',
    question:'A runner covers 200 m in 25 seconds. What’s their speed?',
    answers:['5 m/s','8 m/s','12 m/s','16 m/s'],key:1,reason:'Divide distance by time. 200 metres ÷ 25 seconds gives 8 metres per second.',
    label:'Quick maths',section:'PICK YOUR PACE.',
    features:[['Rapid Fire','Race the clock on a short set of questions. Review each method once the round ends.'],['Live exams','Join a host by code and work to the same deadline as your class.'],['Team Battle','Split into teams for a private quiz. Every correct answer contributes to a shared score.']]
  },
  paper:{
    name:'Paper Lab',links:['Puzzles','Test library','For teachers'],cta:'Try the puzzle',
    title:'Learn by <em>looking closer.</em>',
    description:'A visual puzzle for your next study break. Count the blocks, check your idea and see how the pieces fit.',
    question:'How many cubes are in the stack?',
    answers:['6','8','9','10'],key:3,reason:'Count by layer, including hidden cubes. Six on the bottom, three in the middle and one on top make ten.',
    label:'Spatial reasoning',section:'Inside the notebook',
    features:[['Visual practice','Sketch a solution first. Compare it with a worked example and save the tricky steps.'],['Test library','Find an exam by subject, then narrow the list by topic and difficulty.'],['Teacher tools','Turn a diagram into a classroom question with a short prompt and a worked explanation.']]
  }
}
const c = concepts[design]
document.title = 'QuizTantra / '+c.name
document.body.className=design
const jump = `<a class="button" href="#sample">${c.cta} ${arrow}</a>`
const heading = `<div class="intro">${sprint?'<div class="kicker"><i></i> Gaming Arena &nbsp; / &nbsp; Rapid Fire</div>':''}
  <h1>${c.title}</h1><p>${c.description}</p>
  ${design==='paper'?'':`<div class="actions">${jump}<a class="quiet" href="#features">${forest?'Explore modes':'All modes'} ${svg('<path d="M12 4v16m-7-7 7 7 7-7"/>',17)}</a></div>`}
</div>`
const sample = `<article id="sample" tabindex="-1" aria-labelledby="prompt">
  <div class="meta"><span>${forest?svg('<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5z"/>',20):''}${c.label}</span> <span>Preview</span></div>
  <h2 id="prompt">${c.question}</h2>
  ${design==='paper'?'<p>There are no gaps underneath the visible cubes.</p>':''}
  <div class="options">${c.answers.map((a,i)=>`<button aria-pressed="false">${design==='paper'?'':'<b>'+String.fromCharCode(i+65)+'</b>'}${a}</button>`).join('')}</div>
  <div class="answer" role="status"></div>
</article>`
document.body.innerHTML=`
<header><div class="wrap">
  <a class="brand" href="#top">${svg(marks[design],36)}QuizTantra</a>
  <nav id="nav" aria-label="Product preview">${c.links.map((l,i)=>`<a href="#mode${i}">${l}</a>`).join('')}</nav>
  <button class="theme"></button>
  <a href="#sample" class="headerLink">${forest?'Practice preview':sprint?'Play preview':'Try the puzzle'} ${svg('<path d="M5 19 19 5M6 5h13v13"/>',18)}</a>
  <button class="menu" aria-expanded="false" aria-controls="nav" aria-label="Menu">${svg('<path d="M3 8h18M3 16h18"/>')}</button>
</div></header>
<main>
<section class="hero" aria-label="QuizTantra concept">
  ${forest?valley():''}
  <div class="wrap">
    ${heading}
    ${forest?sample:sprint?dial()+sample:'<div class="sketch"><div class="grid">'+cubes()+'</div>'+sample+'</div>'}
  </div>
</section>
<section id="features" class="wrap">
  <div><div class="kicker">Planned features</div><h2>${c.section}</h2></div>
  <div class="modes">${c.features.map(([name,text],i)=>`<details id="mode${i}" ${i===0?'open':''}>
    <summary><small>0${i+1}</small>${name}${svg('<path d="M4 12h16M12 4v16"/>',20)}</summary><p>${text}</p>
  </details>`).join('')}</div>
</section>
</main>
<footer class="wrap"><span>Design review &nbsp; / &nbsp; ${c.name}</span>
  ${Object.entries(concepts).map(([id,obj])=>`<a href="?design=${id}" ${id===design?'aria-current="page"':''}>${obj.name}</a>`).join('')}
</footer>`
function theme(value){
  document.body.dataset.theme=value
  $('.theme').setAttribute('aria-label',value==='dark'?'Switch to light':'Switch to dark')
  $('.theme').innerHTML=svg(value==='dark'?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>':'<path d="M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z"/>',21)
}
theme(params.get('theme')==='dark'||params.get('theme')==='light'?params.get('theme'):localStorage.getItem(design)||(sprint?'dark':'light'))
$('.theme').onclick=()=>{
  theme(document.body.dataset.theme==='dark'?'light':'dark')
  localStorage.setItem(design,document.body.dataset.theme)
}
function menu(open) {
  $('nav').classList.toggle('open',open)
  $('.menu').setAttribute('aria-expanded',String(open))
}
$('.menu').onclick=()=>{
  menu(!$('nav').classList.contains('open'))
  if($('nav').classList.contains('open')) $('nav a').focus()
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('nav').classList.contains('open')){menu(false);$('.menu').focus()}
})
document.addEventListener('click',e=>{
  if(!e.target.closest('.menu')) menu(false)
  const link=e.target.closest('nav a')
  if(link) {$(link.hash).open=true;$(link.hash+' summary').focus()}
})
const buttons=[...document.querySelectorAll('.options button')]
buttons.forEach((button,i)=>button.onclick=()=>{
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  $('.answer').textContent=i===c.key?'Correct. '+c.reason:'Try again. '+(forest?'Think about the air between you and the mountain.':sprint?'Divide distance by time.':'Count the layers from the bottom up.')
})
