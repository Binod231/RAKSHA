/**
 * The site background, in two parts that scroll with the page:
 * - NepalSky: a soft light at the top of the night-blue page, with a few sparkles.
 * - NepalSkyline: the story band. The Himal, Swayambhu, Dharahara, a Pashupati-style pagoda and a Newari house on the
 *   left; a worker checking a contract on a phone in the middle; a plane leaving for generic Gulf towers on the right.
 *   On the home page it sits under the hero; on other pages it sits above the footer.
 * Pure SVG, no images. On narrow screens the band is cropped to the middle, so the worker and the contract stay in view.
 */
export function NepalSky() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[110vh] overflow-hidden bg-[radial-gradient(1200px_600px_at_50%_0%,#163f72_0%,transparent_70%)] print:hidden">
      <svg className="absolute right-[6%] top-[14%] hidden h-6 w-6 sm:block text-blue-100/70" viewBox="-8 -8 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M0 -7V7M-7 0H7" />
      </svg>
      <svg className="absolute left-[8%] top-[22%] hidden h-4 w-4 sm:block text-blue-100/50" viewBox="-8 -8 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M0 -7V7M-7 0H7" />
      </svg>
    </div>
  );
}

export function NepalSkyline({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none print:hidden ${className}`}>
      <svg className="block h-[260px] w-full sm:h-[340px] lg:h-[400px]" viewBox="0 0 1280 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <path id="ns-shield" d="M32 2.5C39 6.3 48 8.6 58 9v21.5c0 15.6-10.6 26.8-26 32.5C16.6 57.3 6 46.1 6 30.5V9c10-.4 19-2.7 26-6.5z" />
        </defs>

        {/* mountains on the Nepal side, dunes on the far side */}
        <path d="M0 250 L70 205 L130 228 L220 150 L280 195 L370 125 L430 175 L520 140 L600 190 L680 160 L760 215 L820 260 L1280 280 L1280 380 L0 380Z" fill="#1d4d8c" opacity="0.55" />
        <path d="M220 150 L240 167 L253 161 L266 176 M370 125 L392 145 L406 139 L420 157 M520 140 L538 156 L552 151 L564 165" fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        <path d="M820 330 Q920 290 1020 320 T1280 300 V380 H820Z" fill="#1d4d8c" opacity="0.45" />
        <path d="M0 320 Q130 280 260 315 T520 305 T760 320 L820 330 V380 H0Z" fill="#0f3260" />

        {/* sun and sparkles */}
        <g fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round" opacity="0.85">
          <circle cx="120" cy="80" r="18" />
          <path d="M120 52 V45 M120 108 V115 M92 80 H85 M148 80 H155 M100 60 L95 55 M140 100 L145 105 M140 60 L145 55 M100 100 L95 105" />
          <path d="M300 53V67M293 60H307 M1200 53V67M1193 60H1207 M560 85V95M555 90H565 M900 135V145M895 140H905" />
        </g>

        {/* flight path and plane */}
        <path d="M700 205 Q860 60 1080 70" fill="none" stroke="#e8f0fa" strokeWidth="2" strokeDasharray="6 8" opacity="0.7" />
        <g transform="translate(1100 68) rotate(8)" fill="#e8f0fa">
          <path d="M-26 0 Q-26 -4 -20 -4 L18 -4 Q26 -3 28 0 Q26 3 18 4 L-20 4 Q-26 4 -26 0Z" />
          <path d="M-2 -4 L-12 -20 L-6 -20 L10 -4Z M-2 4 L-12 20 L-6 20 L10 4Z M-22 -3 L-28 -12 L-24 -12 L-16 -3Z" />
        </g>

        {/* Nepal: Newari house, Dharahara, Swayambhu, pagoda */}
        <g fill="#0b2649" stroke="#e8f0fa" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
          <rect x="20" y="320" width="70" height="60" />
          <path d="M10 320 L100 320 L87 298 L23 298Z" />
          <rect x="130" y="345" width="44" height="35" />
          <path d="M137 345 L167 345 L162 190 L142 190Z" />
          <rect x="139" y="179" width="26" height="11" />
          <rect x="144" y="155" width="16" height="24" />
          <path d="M142 155 A10 10 0 0 1 162 155Z" />
          <rect x="200" y="362" width="200" height="18" />
          <rect x="213" y="349" width="174" height="13" />
          <path d="M225 349 A75 75 0 0 1 375 349Z" />
          <rect x="285" y="250" width="30" height="24" />
          <path d="M287 250 L313 250 L306 200 L294 200Z" />
          <path d="M290 200 Q300 188 310 200Z" />
          <rect x="425" y="360" width="100" height="20" />
          <rect x="440" y="336" width="70" height="24" />
          <path d="M415 336 L535 336 L510 313 L440 313Z" />
          <rect x="455" y="293" width="40" height="20" />
          <path d="M435 293 L515 293 L495 272 L455 272Z" />
        </g>
        <g fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round">
          <path d="M152 145 V124 M300 188 V172 M475 272 V255" />
          <path d="M290 263 q4 -3 8 0 M302 263 q4 -3 8 0" />
          <path d="M300 176 Q255 260 213 349 M300 176 Q345 260 387 349" strokeWidth="1.4" opacity="0.8" />
        </g>
        <g>
          <rect x="32" y="336" width="12" height="12" fill="#e8f0fa" />
          <rect x="66" y="336" width="12" height="12" fill="#8fb2e3" />
          <rect x="148" y="300" width="6" height="10" fill="#e8f0fa" />
          <rect x="148" y="250" width="6" height="10" fill="#8fb2e3" />
          <rect x="148" y="210" width="6" height="10" fill="#e8f0fa" />
          <rect x="465" y="340" width="20" height="20" fill="#f3c98b" />
          <rect x="262" y="220" width="5" height="7" fill="#d7263d" />
          <rect x="250" y="244" width="5" height="7" fill="#e8f0fa" />
          <rect x="238" y="268" width="5" height="7" fill="#f3c98b" />
          <rect x="226" y="292" width="5" height="7" fill="#8fb2e3" />
          <rect x="333" y="220" width="5" height="7" fill="#8fb2e3" />
          <rect x="345" y="244" width="5" height="7" fill="#d7263d" />
          <rect x="357" y="268" width="5" height="7" fill="#e8f0fa" />
          <rect x="369" y="292" width="5" height="7" fill="#f3c98b" />
        </g>

        {/* the worker: suitcase, backpack, dhaka topi, phone scanning the contract */}
        <g transform="translate(620 0)">
          <rect x="-48" y="334" width="28" height="46" rx="4" fill="#d7263d" stroke="#e8f0fa" strokeWidth="2.5" />
          <path d="M-40 334 V326 H-28 V334" fill="none" stroke="#e8f0fa" strokeWidth="2.5" />
          <rect x="-24" y="268" width="16" height="40" rx="5" fill="#1d4d8c" stroke="#e8f0fa" strokeWidth="2.5" />
          <path d="M-8 322 L-12 378 M6 322 L10 378" stroke="#0b2649" strokeWidth="11" strokeLinecap="round" />
          <path d="M-14 268 Q-1 260 12 268 L14 326 H-16Z" fill="#8fb2e3" stroke="#e8f0fa" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="-1" cy="248" r="13" fill="#e2b48c" stroke="#e8f0fa" strokeWidth="2.5" />
          <path d="M-13 241 L-11 231 H9 L11 241 Z" fill="#d7263d" stroke="#e8f0fa" strokeWidth="2" />
          <path d="M-8 236 H6" stroke="#f3c98b" strokeWidth="1.5" />
          <path d="M10 274 L28 292" stroke="#8fb2e3" strokeWidth="8" strokeLinecap="round" />
          <rect x="24" y="276" width="14" height="24" rx="3" fill="#081f3f" stroke="#e8f0fa" strokeWidth="2.5" />
          <path d="M38 280 L66 228 L94 282 L38 296Z" fill="#f3c98b" opacity="0.12" />
          <path d="M38 280 L66 228 M38 296 L94 282" stroke="#f3c98b" strokeWidth="1.5" strokeDasharray="3 4" />
          <g transform="translate(64 196)">
            <path d="M0 0 H30 L40 10 V60 H0Z" fill="#ffffff" stroke="#0a2a57" strokeWidth="2" strokeLinejoin="round" />
            <path d="M30 0 V10 H40" fill="#dce8f8" stroke="#0a2a57" strokeWidth="2" strokeLinejoin="round" />
            <path d="M6 14 H24 M6 22 H34 M6 30 H30" stroke="#8fb2e3" strokeWidth="2.5" strokeLinecap="round" />
            <g transform="translate(14 34) scale(0.36)">
              <use href="#ns-shield" fill="#0e2d58" />
              <path d="M19.5 35 28.5 44 45 25" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>

        {/* abroad: generic towers and a palm, no country named */}
        <g fill="#0b2649" stroke="#e8f0fa" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
          <rect x="960" y="250" width="40" height="130" />
          <path d="M1030 380 V200 L1046 170 L1062 200 V380Z" />
          <rect x="1090" y="280" width="46" height="100" />
          <rect x="1160" y="230" width="36" height="150" />
          <path d="M1210 380 V300 H1250 V380" />
        </g>
        <g fill="#e8f0fa">
          <rect x="970" y="265" width="8" height="8" />
          <rect x="984" y="265" width="8" height="8" opacity="0.6" />
          <rect x="970" y="290" width="8" height="8" opacity="0.6" />
          <rect x="984" y="290" width="8" height="8" />
          <rect x="1042" y="215" width="8" height="10" />
          <rect x="1042" y="250" width="8" height="10" opacity="0.6" />
          <rect x="1042" y="285" width="8" height="10" />
          <rect x="1100" y="295" width="8" height="8" opacity="0.6" />
          <rect x="1118" y="295" width="8" height="8" />
          <rect x="1170" y="245" width="8" height="8" />
          <rect x="1170" y="275" width="8" height="8" opacity="0.6" />
          <rect x="1170" y="305" width="8" height="8" />
        </g>
        <g fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round">
          <path d="M905 380 Q900 330 912 290" />
          <path d="M912 290 Q890 280 876 292 M912 290 Q932 278 948 288 M912 290 Q900 268 886 266 M912 290 Q926 268 942 266" />
        </g>

        {/* ground */}
        <rect x="0" y="380" width="1280" height="40" fill="#0a2347" />
        <line x1="0" y1="380" x2="1280" y2="380" stroke="#e8f0fa" strokeWidth="2.5" />
      </svg>
    </div>
  );
}

/**
 * The footer band: the Himal with snow, and Nepal's buildings across the width (Newari houses, Dharahara, Swayambhu,
 * a Pashupati-style pagoda and Janaki Mandir). No worker or plane, so it does not repeat the story band on the home page.
 */
export function FooterSkylineArt() {
  const line = { fill: "#0b2649", stroke: "#e8f0fa", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg aria-hidden="true" className="block h-[150px] w-full sm:h-[200px]" viewBox="0 0 1280 220" preserveAspectRatio="xMidYMax slice">
      <path d="M0 140 L90 95 L150 118 L250 50 L320 98 L420 30 L490 82 L590 45 L660 92 L760 40 L840 96 L940 52 L1020 100 L1120 60 L1200 104 L1280 80 V200 H0Z" fill="#1d4d8c" opacity="0.5" />
      <path d="M250 50 L272 68 L286 62 L300 80 M420 30 L444 50 L458 44 L474 64 M760 40 L782 58 L796 52 L810 70 M1120 60 L1140 76 L1153 71 L1166 86" fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
      <path d="M0 165 Q160 135 320 160 T640 152 T960 158 T1280 150 V200 H0Z" fill="#0f3260" />
      <g {...line}>
        {/* Newari house */}
        <rect x="30" y="150" width="70" height="50" />
        <path d="M20 150 L110 150 L97 130 L33 130Z" />
        {/* Dharahara */}
        <rect x="140" y="172" width="40" height="28" />
        <path d="M146 172 L174 172 L170 56 L150 56Z" />
        <rect x="147" y="46" width="26" height="10" />
        <rect x="152" y="26" width="16" height="20" />
        <path d="M150 26 A10 10 0 0 1 170 26Z" />
        {/* Swayambhu */}
        <rect x="215" y="186" width="170" height="14" />
        <rect x="226" y="176" width="148" height="10" />
        <path d="M236 176 A64 64 0 0 1 364 176Z" />
        <rect x="287" y="92" width="26" height="20" />
        <path d="M289 92 L311 92 L305 52 L295 52Z" />
        <path d="M291 52 Q300 42 309 52Z" />
        {/* pagoda */}
        <rect x="440" y="182" width="96" height="18" />
        <rect x="454" y="162" width="68" height="20" />
        <path d="M430 162 L546 162 L522 142 L454 142Z" />
        <rect x="468" y="126" width="40" height="16" />
        <path d="M450 126 L526 126 L506 108 L470 108Z" />
        {/* houses */}
        <rect x="590" y="156" width="60" height="44" />
        <path d="M580 156 L660 156 L648 138 L592 138Z" />
        {/* Janaki Mandir */}
        <rect x="700" y="110" width="20" height="90" />
        <path d="M698 110 A12 12 0 0 1 722 110Z" />
        <rect x="852" y="110" width="20" height="90" />
        <path d="M850 110 A12 12 0 0 1 874 110Z" />
        <rect x="718" y="150" width="136" height="50" />
        <path d="M761 150 A25 25 0 0 1 811 150Z" />
        <path d="M730 150 A7 7 0 0 1 744 150Z M828 150 A7 7 0 0 1 842 150Z" />
        {/* second pagoda and houses */}
        <rect x="920" y="168" width="70" height="32" />
        <path d="M908 168 L1002 168 L984 150 L926 150Z" />
        <rect x="936" y="134" width="38" height="16" />
        <path d="M922 134 L988 134 L972 118 L938 118Z" />
        <rect x="1040" y="150" width="80" height="50" />
        <path d="M1030 150 L1130 150 L1115 128 L1045 128Z" />
        <rect x="1160" y="160" width="64" height="40" />
        <path d="M1150 160 L1234 160 L1222 142 L1162 142Z" />
      </g>
      <g fill="none" stroke="#e8f0fa" strokeWidth="2.5" strokeLinecap="round">
        <path d="M160 16 V2 M300 42 V28 M488 108 V94 M955 118 V106 M786 125 V112" />
        <path d="M291 104 q4 -3 8 0 M302 104 q4 -3 8 0" />
        <path d="M300 46 Q262 110 226 176 M300 46 Q338 110 374 176" strokeWidth="1.4" opacity="0.8" />
        <path d="M745 200 V180 A9 9 0 0 1 763 180 V200 M777 200 V176 A9 9 0 0 1 795 176 V200 M809 200 V180 A9 9 0 0 1 827 180 V200" />
      </g>
      <g>
        <rect x="42" y="164" width="12" height="12" fill="#e8f0fa" />
        <rect x="76" y="164" width="12" height="12" fill="#8fb2e3" />
        <rect x="157" y="80" width="6" height="10" fill="#e8f0fa" />
        <rect x="157" y="120" width="6" height="10" fill="#8fb2e3" />
        <rect x="478" y="166" width="20" height="16" fill="#f3c98b" />
        <rect x="602" y="168" width="12" height="12" fill="#e8f0fa" />
        <rect x="628" y="168" width="12" height="12" fill="#8fb2e3" />
        <rect x="1054" y="164" width="14" height="14" fill="#e8f0fa" />
        <rect x="1092" y="164" width="14" height="14" fill="#8fb2e3" />
        <rect x="1174" y="172" width="12" height="12" fill="#e8f0fa" />
        <rect x="264" y="76" width="5" height="7" fill="#d7263d" />
        <rect x="252" y="100" width="5" height="7" fill="#f3c98b" />
        <rect x="240" y="124" width="5" height="7" fill="#e8f0fa" />
        <rect x="331" y="76" width="5" height="7" fill="#8fb2e3" />
        <rect x="343" y="100" width="5" height="7" fill="#d7263d" />
        <rect x="355" y="124" width="5" height="7" fill="#f3c98b" />
      </g>
      <rect x="0" y="200" width="1280" height="20" fill="#081f3f" />
      <line x1="0" y1="200" x2="1280" y2="200" stroke="#e8f0fa" strokeWidth="2.5" />
    </svg>
  );
}
