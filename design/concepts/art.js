// Original, deterministic artwork. No participant data or external assets.
const range = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('')
function valley() {
  let seed = 73
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function grove(x, y, width, height, slope, count, color) {
    return '<g fill="'+color+'">'+range(count,i=>{
      const t = i/count
      const s = height * (.34 + .78 * rand()) / 100
      return '<use href="#fir" transform="translate('+(x+width*t)+' '+(y+t*slope+rand()*12)+') scale('+s+')"/>'
    })+'</g>'
  }
  return `<svg class="valley" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <path id="fir" d="M-2 0V-12L-23 -8L-13 -20L-21 -18L-11 -29L-17 -27L-8 -42L-14 -39L-7 -51L-12 -48L-5 -63L-8 -61L-3 -78L-5 -75L0 -100L5 -74L3 -77L9 -60L5 -63L13 -47L7 -51L15 -38L9 -41L19 -26L12 -29L22 -16L13 -20L24 -8L2 -12V0Z"/>
      <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3" stitchTiles="stitch"/></filter>
    </defs>
    <circle cx="707" cy="190" r="132" fill="var(--sun)"/>
    <g fill="none" stroke="var(--pine)" stroke-width="2.3" stroke-linecap="round">
      <path d="M471 136q13 -2 20 8q4 -13 18 -15M521 109q9 0 15 6q5 -9 14 -9M535 159q8 -3 13 4q3 -8 11 -11"/>
    </g>
    <path fill="var(--mist)" d="M0 548L351 366L395 362L535 258L551 261L610 221L635 230L734 172L812 211L880 161L930 185L1000 128V680H0Z"/>
    <path fill="var(--far)" d="M0 646L438 394L578 352L648 302L698 288L887 189L915 191L1000 136V680H0Z"/>
    <path fill="var(--mid)" d="M0 615Q342 467 490 431T804 319L1000 241V680H0Z"/>
    ${grove(720,377,300,49,-138,170,'var(--mid)')}
    <path fill="var(--lake)" d="M0 490H1000V680H0Z"/>
    <path fill="var(--deep)" d="M1030 300Q940 329 800 432T480 513Q844 525 958 540L1000 549Z"/>
    ${grove(752,472,265,110,-160,135,'var(--deep)')}
    <path fill="var(--mid)" d="M0 430L411 511L348 522L568 543L0 585Z"/>
    <path fill="var(--deep)" d="M0 650Q265 550 582 552Q320 572 291 591Q319 603 621 603L638 680H0Z"/>
    <path fill="var(--pine)" d="M0 680L0 658Q252 609 458 622T750 568L1000 477V680Z"/>
    ${grove(62,678,386,56,-48,180,'var(--pine)')}
    ${grove(698,625,321,212,-172,96,'var(--pine)')}
    ${grove(915,681,120,377,-90,17,'var(--near)')}
    <path fill="var(--near)" d="M398 680Q835 599 1000 511V680Z"/>
    ${grove(437,695,436,96,-80,115,'var(--near)')}
    <path d="M268 533h86m-54 6h98m30 27h123m-36 8h84m-246 11h124" stroke="var(--sky)" stroke-width="2"/>
    <rect width="100%" height="100%" filter="url(#paper)" opacity=".14" style="mix-blend-mode:multiply"/>
  </svg>`
}
function dial() {
  return `<svg class="dial" viewBox="-220 -220 440 440" aria-hidden="true">
    <g stroke="currentColor" fill="none">
      <circle r="201" stroke-dasharray="2 6" opacity=".45"/>
      <circle r="157" stroke-width="14" opacity=".12"/>
      <circle r="157" stroke="var(--accent)" stroke-width="14" stroke-dasharray="740 1000" transform="rotate(-90)"/>
      ${range(120,i=>'<path transform="rotate('+i*3+')" stroke-width="'+(i%5?1:3)+'" d="M0 -192v'+(i%5?9:18)+'"/>')}
      <circle r="131" stroke-dasharray="1 5"/>
    </g>
    <g fill="currentColor" text-anchor="middle">
      <text style="font:13px monospace;letter-spacing:3px" y="-77">ROUND 01</text>
      <text style="font:128px Anton" y="59">45</text>
      <text style="font:13px monospace;letter-spacing:3px" y="94">SECONDS</text>
    </g>
    <path fill="var(--accent)" d="M-9 -216H9L0 -203Z"/>
  </svg>`
}
function cubes() {
  let blocks=''
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) for(let z=0;z<3-i-j;z++){
    blocks+=`<g transform="translate(${(i-j)*48} ${(i+j)*26-z*54})">
      <path fill="${z===2||i===2||j===2?'#c3fa38':'#fff'}" d="M0 -26L48 0V54L0 80L-48 54V0Z"/>
      <path fill="${z===2||i===2||j===2?'#a4d02d':'url(#hatch)'}" d="M0 26L48 0V54L0 80Z"/>
      <path fill="none" d="M-48 0L0 26V80M0 26L48 0"/>
    </g>`
  }
  return `<svg viewBox="-240 -170 480 360" class="blocks" role="img" aria-label="Three steps of cubes. The bottom layer is a triangle with rows of three, two and one. Each higher layer has one fewer row.">
    <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="#161616" stroke-width="1.5"/></pattern></defs>
    <g stroke="#141414" stroke-width="2.4" stroke-linejoin="round">${blocks}</g>
    <g stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round">
      <path d="M-70 -108l-15 -6m23 -6l-7 -14m-9 35l-15 5M119 -92q82 25 34 94m-1 -18l1 18l15 -7"/>
    </g>
  </svg>`
}
