// The hand-painted meadow behind every screen, as SVG markup (static and trusted), for the web and
// mobile apps. Colours are CSS variables (named like shared/tokens.js), so the dark theme turns it
// into a night scene. SCENE_DEFS holds the gradients and the painterly filters (wobbly ink edges,
// soft clouds, leafy canopies, brushed grass); the web renders it once per page with <SceneDefs>.

export const SCENE_DEFS = `
<defs>
<linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" style="stop-color:var(--sky-1)"/><stop offset=".55" style="stop-color:var(--sky-2)"/><stop offset="1" style="stop-color:var(--sky-3)"/>
</linearGradient>
<linearGradient id="g-hill-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--hill-b1)"/><stop offset="1" style="stop-color:var(--hill-b2)"/></linearGradient>
<linearGradient id="g-hill-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--hill-f1)"/><stop offset="1" style="stop-color:var(--hill-f2)"/></linearGradient>
<radialGradient id="g-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8e6" stop-opacity=".9"/><stop offset="1" stop-color="#fff8e6" stop-opacity="0"/></radialGradient>
<!-- wobbly, hand-inked edges -->
<filter id="f-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
<!-- soft painted clouds -->
<filter id="f-cloud" x="-20%" y="-30%" width="140%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="9"/><feDisplacementMap in="SourceGraphic" scale="26"/><feGaussianBlur stdDeviation="1.6"/></filter>
<!-- leafy canopy -->
<filter id="f-leaf" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="10"/></filter>
<!-- grass: vertical brush strokes clipped to the hill -->
<filter id="f-grass" x="0" y="-5%" width="100%" height="110%">
<feTurbulence type="fractalNoise" baseFrequency=".55 .025" numOctaves="2" seed="7" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 .37  0 0 0 0 .54  0 0 0 0 .2  0 0 0 2.2 -1.05" result="strokes"/>
<feComposite in="strokes" in2="SourceGraphic" operator="in" result="blades"/>
<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="blades"/></feMerge>
</filter>
</defs>
`;

export const SCENE_ART = `
<rect width="1440" height="560" fill="url(#g-sky)"/>
<circle cx="1180" cy="120" r="150" fill="url(#g-sun)" style="opacity:var(--sun-op)"/>
<!-- night: moon and stars -->
<g style="opacity:var(--moon-op)"><circle cx="1150" cy="110" r="26" fill="#f6f1d9"/><circle cx="1162" cy="102" r="24" style="fill:var(--sky-1)"/></g>
<g fill="#fff" style="opacity:var(--star-op)">
<circle class="sc-star" cx="160" cy="90" r="1.6"/><circle class="sc-star" cx="320" cy="150" r="1.2" style="animation-delay:-1s"/><circle class="sc-star" cx="510" cy="70" r="1.8"/><circle class="sc-star" cx="700" cy="130" r="1.2" style="animation-delay:-2s"/>
<circle class="sc-star" cx="880" cy="60" r="1.5"/><circle class="sc-star" cx="1010" cy="170" r="1.1" style="animation-delay:-.5s"/><circle class="sc-star" cx="1300" cy="80" r="1.7"/><circle class="sc-star" cx="1380" cy="190" r="1.2" style="animation-delay:-1.5s"/>
<circle class="sc-star" cx="80" cy="200" r="1.1"/><circle class="sc-star" cx="620" cy="210" r="1.3" style="animation-delay:-2.4s"/>
</g>
<!-- clouds: white bodies with pink/lilac shade, inked loosely -->
<g class="sc-cloud" filter="url(#f-cloud)">
<g style="fill:var(--cloud-shade)"><ellipse cx="250" cy="236" rx="150" ry="36"/><circle cx="200" cy="208" r="44"/><circle cx="290" cy="200" r="52"/><circle cx="360" cy="222" r="34"/></g>
<g style="fill:var(--cloud)"><circle cx="190" cy="196" r="40"/><circle cx="270" cy="178" r="52"/><circle cx="340" cy="200" r="36"/><ellipse cx="260" cy="214" rx="130" ry="26"/><circle cx="135" cy="214" r="26"/></g>
</g>
<g class="sc-cloud slow" filter="url(#f-cloud)">
<g style="fill:var(--cloud-shade)"><ellipse cx="640" cy="318" rx="110" ry="24"/><circle cx="610" cy="300" r="30"/><circle cx="672" cy="296" r="34"/></g>
<g style="fill:var(--cloud)"><circle cx="600" cy="292" r="28"/><circle cx="660" cy="282" r="34"/><ellipse cx="640" cy="304" rx="96" ry="18"/></g>
</g>
<g class="sc-cloud" filter="url(#f-cloud)" style="animation-delay:-12s">
<g style="fill:var(--cloud-shade-2)"><ellipse cx="900" cy="284" rx="90" ry="20"/><circle cx="890" cy="266" r="26"/></g>
<g style="fill:var(--cloud)"><circle cx="880" cy="262" r="24"/><circle cx="925" cy="258" r="28"/><ellipse cx="900" cy="274" rx="80" ry="14"/></g>
</g>
<g class="sc-cloud slow" filter="url(#f-cloud)">
<g style="fill:var(--cloud-shade)"><ellipse cx="1280" cy="262" rx="170" ry="34"/><circle cx="1250" cy="232" r="46"/><circle cx="1340" cy="236" r="40"/></g>
<g style="fill:var(--cloud)"><circle cx="1230" cy="222" r="40"/><circle cx="1300" cy="208" r="50"/><circle cx="1375" cy="226" r="34"/><ellipse cx="1290" cy="244" rx="150" ry="24"/></g>
</g>
<!-- birds -->
<g fill="none" style="stroke:var(--bird)" stroke-width="1.6" stroke-linecap="round">
<path d="M470 150q5-5 10 0q5-5 10 0"/><path d="M500 170q4-4 8 0q4-4 8 0"/><path d="M780 120q4-4 8 0q4-4 8 0"/><path d="M1060 200q4-4 8 0q4-4 8 0"/>
</g>
<!-- far mountains with snow -->
<g filter="url(#f-rough)">
<path d="M0 430 L90 400 L170 410 L250 372 L320 392 L390 360 L450 382 L520 396 L600 380 L700 404 L1440 404 L1440 470 L0 470Z" style="fill:var(--mtn)" opacity=".85"/>
<path d="M380 364 L390 360 L402 368 L396 372 Z M244 376 L250 372 L258 379 Z" style="fill:var(--mtn-snow)"/>
</g>
<!-- far tree line -->
<g filter="url(#f-leaf)" style="fill:var(--far-trees)">
<circle cx="40" cy="440" r="22"/><circle cx="80" cy="436" r="18"/><circle cx="300" cy="432" r="14"/><circle cx="330" cy="428" r="18"/><circle cx="360" cy="434" r="12"/>
<circle cx="980" cy="420" r="14"/><circle cx="1010" cy="416" r="18"/><circle cx="1040" cy="422" r="12"/>
</g>
<!-- back hill -->
<path d="M0 470 C 220 430, 420 446, 640 440 S 1000 412, 1180 404 S 1380 392, 1440 396 L1440 560 L0 560Z" fill="url(#g-hill-b)" filter="url(#f-rough)"/>
<!-- pines (left & right) -->
<g filter="url(#f-rough)">
<g transform="translate(250 452)"><polygon points="0,-62 18,-20 -18,-20" style="fill:var(--pine)"/><polygon points="0,-40 22,4 -22,4" style="fill:var(--pine-dark)"/><rect x="-2" y="4" width="4" height="8" style="fill:var(--trunk)"/></g>
<g transform="translate(292 450) scale(.75)"><polygon points="0,-62 18,-20 -18,-20" style="fill:var(--pine)"/><polygon points="0,-40 22,4 -22,4" style="fill:var(--pine-dark)"/></g>
<g transform="translate(1160 412) scale(1.15)"><polygon points="0,-62 18,-20 -18,-20" style="fill:var(--pine)"/><polygon points="0,-40 22,4 -22,4" style="fill:var(--pine-dark)"/><rect x="-2" y="4" width="4" height="8" style="fill:var(--trunk)"/></g>
<g transform="translate(1205 410) scale(.9)"><polygon points="0,-62 18,-20 -18,-20" style="fill:var(--tree-warm)"/><polygon points="0,-40 22,4 -22,4" style="fill:var(--tree-warm-dark)"/></g>
<g transform="translate(1240 408) scale(1.05)"><polygon points="0,-62 18,-20 -18,-20" style="fill:var(--pine)"/><polygon points="0,-40 22,4 -22,4" style="fill:var(--pine-dark)"/></g>
</g>
<!-- barn on the right hill -->
<g filter="url(#f-rough)" transform="translate(1300 330)">
<polygon points="-6,46 70,0 160,46" style="fill:var(--barn-dark)"/>
<rect x="6" y="44" width="150" height="76" style="fill:var(--barn)"/>
<g style="stroke:var(--barn-dark)" stroke-width="1.5" opacity=".55"><path d="M26 46v74M46 46v74M66 46v74M86 46v74M106 46v74M126 46v74M146 46v74"/></g>
<rect x="22" y="70" width="34" height="50" style="fill:var(--barn-dark)"/>
<path d="M22 70l34 50M56 70l-34 50" style="stroke:var(--barn-trim)" stroke-width="2.5"/>
<rect x="22" y="70" width="34" height="50" fill="none" style="stroke:var(--barn-trim)" stroke-width="2.5"/>
<rect x="62" y="20" width="16" height="16" style="fill:var(--window)"/>
<path d="M-6 46 L70 0 L160 46" fill="none" style="stroke:var(--barn-trim)" stroke-width="3"/>
</g>
<!-- big round tree, centre -->
<g filter="url(#f-leaf)">
<rect x="626" y="400" width="10" height="44" style="fill:var(--trunk)"/>
<g style="fill:var(--tree-dark)"><circle cx="606" cy="392" r="34"/><circle cx="660" cy="388" r="36"/><circle cx="632" cy="402" r="34"/></g>
<g style="fill:var(--tree)"><circle cx="612" cy="370" r="32"/><circle cx="650" cy="356" r="34"/><circle cx="676" cy="378" r="26"/><circle cx="628" cy="342" r="26"/></g>
</g>
<!-- left cluster: autumn + green -->
<g filter="url(#f-leaf)">
<rect x="62" y="470" width="8" height="40" style="fill:var(--trunk)"/>
<g style="fill:var(--tree-warm-dark)"><circle cx="46" cy="466" r="34"/><circle cx="92" cy="460" r="30"/></g>
<g style="fill:var(--tree-warm)"><circle cx="50" cy="440" r="32"/><circle cx="88" cy="430" r="28"/><circle cx="66" cy="412" r="24"/></g>
<g style="fill:var(--tree-dark)"><circle cx="150" cy="486" r="26"/><circle cx="184" cy="480" r="22"/></g>
<g style="fill:var(--tree)"><circle cx="156" cy="466" r="22"/><circle cx="180" cy="460" r="18"/></g>
</g>
<!-- front meadow with brushed grass -->
<path d="M0 520 C 200 494, 420 506, 640 488 S 1040 452, 1220 446 S 1400 430, 1440 432 L1440 560 L0 560Z" fill="url(#g-hill-f)" filter="url(#f-grass)"/>
<path d="M0 520 C 200 494, 420 506, 640 488 S 1040 452, 1220 446 S 1400 430, 1440 432" fill="none" style="stroke:var(--blade)" stroke-width="1.2" opacity=".5" filter="url(#f-rough)"/>
<!-- rocks, flowers -->
<g filter="url(#f-rough)" style="fill:var(--rock)"><ellipse cx="420" cy="530" rx="26" ry="9"/><ellipse cx="1030" cy="500" rx="18" ry="6"/><ellipse cx="860" cy="540" rx="12" ry="5"/></g>
<g style="fill:var(--flower-1)">
<circle cx="120" cy="540" r="2.2"/><circle cx="210" cy="532" r="1.8"/><circle cx="330" cy="546" r="2"/><circle cx="520" cy="528" r="1.8"/><circle cx="700" cy="520" r="2.2"/><circle cx="760" cy="548" r="1.8"/>
<circle cx="940" cy="512" r="2"/><circle cx="1100" cy="498" r="2.2"/><circle cx="1180" cy="520" r="1.8"/><circle cx="1300" cy="488" r="2"/><circle cx="1360" cy="530" r="2.2"/><circle cx="600" cy="552" r="2"/>
</g>
<g style="fill:var(--flower-2)"><circle cx="160" cy="550" r="2"/><circle cx="470" cy="548" r="2.2"/><circle cx="820" cy="530" r="2"/><circle cx="1010" cy="532" r="2"/><circle cx="1250" cy="506" r="2.2"/></g>
`;
