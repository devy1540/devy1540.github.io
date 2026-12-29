const sketches: Record<string, React.ReactNode> = {
  "ai-diagnostic-pipeline": (<>
    <path d="M31 45H48Q52 45 52 41V21Q52 17 56 17H71 M31 45H71 M31 45H48Q52 45 52 49V69Q52 73 56 73H71 M93 17H106Q110 17 110 21V69Q110 73 106 73H93M93 45H128"/>
    <rect x="15" y="33" width="20" height="24" rx="3" fill="var(--background)"/>
    <path d="M20 39h10m-10 5h10m-10 5h6"/>
    <rect x="65" y="9" width="31" height="17" rx="3" fill="var(--background)"/>
    <path d="M71 15h18m-18 5h11"/>
    <rect x="65" y="37" width="31" height="17" rx="3" fill="var(--background)"/>
    <path d="M71 43h18m-18 5h11"/>
    <rect x="65" y="65" width="31" height="17" rx="3" fill="var(--background)"/>
    <path d="M71 71h18m-18 5h11"/>
    <circle cx="135" cy="45" r="10" fill="currentColor"/>
    <path stroke="var(--background)" d="M130 45l3 3 6-6"/>
  </>),
  "cs-automation": (<>
    <rect x="16" y="28" width="34" height="25" rx="3" fill="var(--background)"/>
    <path d="M23 35h20m-20 6h13M50 41h15M92 41h10V22h12M102 41v24h12"/>
    <path d="M65 41l13-13 14 13-14 14Z" fill="var(--background)"/>
    <rect x="114" y="12" width="28" height="20" rx="3" fill="currentColor"/>
    <path stroke="var(--background)" d="M121 20h14m-14 5h9"/>
    <circle cx="128" cy="60" r="5" fill="var(--background)"/>
    <path d="M117 74v-2q0-5 11-5t11 5v2"/>
  </>),
  "payment-system": (<>
    <rect x="17" y="21" width="65" height="43" rx="3" fill="var(--background)"/>
    <rect x="25" y="29" width="65" height="43" rx="3" fill="var(--background)"/>
    <path d="M25 40H90 M32 56h17m-17 6h25M90 51h18"/>
    <rect x="70" y="54" width="12" height="7" rx="3" fill="var(--muted)"/>
    <path d="M125 23Q133 30 144 31V46Q144 61 125 69Q106 61 106 46V31Q117 30 125 23Z" fill="currentColor"/>
    <path d="M117 45l6 6 11-12" stroke="var(--background)" strokeWidth="2"/>
  </>),
  "ai-agent-workflow": (<>
    <path d="M21 54H140 M35 54c15 0 4-27 21-27h50c15 0 5 27 21 27"/>
    <circle cx="21" cy="54" r="5" fill="var(--background)"/>
    <circle cx="60" cy="27" r="5" fill="var(--background)"/>
    <circle cx="96" cy="27" r="5" fill="var(--background)"/>
    <circle cx="81" cy="54" r="5" fill="var(--background)"/>
    <circle cx="135" cy="54" r="9" fill="currentColor"/>
    <path d="M63 69l-5 4 5 4m12-8 5 4-5 4m-4-10-4 12"/>
  </>),
  "stt-mac-studio": (<>
    <path d="M13 41v8"/>
    <path d="M17 38v14"/>
    <path d="M21 42v6"/>
    <path d="M25 35v20"/>
    <path d="M29 25v40"/>
    <path d="M33 32.5v25"/>
    <path d="M37 22.5v45"/>
    <path d="M41 39v12"/>
    <path d="M45 31v28"/>
    <path d="M49 18v54"/>
    <path d="M53 29.5v31"/>
    <path d="M57 40v10"/>
    <path d="M61 34v22"/>
    <path d="M65 27.5v35"/>
    <path d="M69 36.5v17"/>
    <path d="M73 42v6"/>
    <path d="M77 40.5v9"/>
    <path d="M81 43v4"/>
    <path d="M90 45h14m-5-5 5 5-5 5"/>
    <rect x="113" y="36" width="31" height="17" rx="3" fill="var(--background)"/>
    <path d="M119 42h18m-18 5h11"/>
  </>),
  "notification-server": (<>
    <path d="M42 44H65M84 44H99V19H119M99 44H119M99 44V71H119"/>
    <rect x="15" y="27" width="31" height="35" rx="3" fill="var(--background)"/>
    <path d="M9 34h20M12 41h23M6 48h22M16 55h18"/>
    <circle cx="74" cy="44" r="12" fill="currentColor"/>
    <path d="M69 44h10m-4-4 4 4-4 4" stroke="var(--background)" strokeWidth="2"/>
    <rect x="119" y="12" width="24" height="15" rx="3" fill="var(--background)"/>
    <path d="M119 13l12 9 12-9M119 25l8-6m8 0 8 6"/>
    <path d="M119 36h23v14h-13l-6 5v-5h-4Z" fill="var(--background)"/>
    <path d="M124 41h13m-13 4h7M123 75h16l-2-4v-3a6 6 0 0 0-12 0v3Zm6 3q2 3 4 0"/>
  </>),
  "student-experience": (<>
    <rect x="35" y="13" width="74" height="60" rx="3" fill="var(--background)"/>
    <path d="M35 29h74M51 9v10M93 9v10"/>
    <rect x="46" y="36" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="60" y="36" width="7" height="5" rx="3" fill="var(--border)"/>
    <rect x="74" y="36" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="88" y="36" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="46" y="47" width="7" height="5" rx="3" fill="var(--border)"/>
    <rect x="60" y="47" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="74" y="47" width="7" height="5" rx="3" fill="var(--border)"/>
    <rect x="88" y="47" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="46" y="58" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="60" y="58" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="74" y="58" width="7" height="5" rx="3" fill="var(--background)"/>
    <rect x="88" y="58" width="7" height="5" rx="3" fill="var(--background)"/>
    <circle cx="109" cy="57" r="20" fill="currentColor"/>
    <path d="M104 50v14m10-14v14" stroke="var(--background)" strokeWidth="4"/>
  </>),
  "cloud-resource-optimization": (<>
    <rect x="13" y="14" width="26" height="15" rx="3" fill="var(--background)"/>
    <path d="M18 19h8m-8 5h5"/>
    <circle cx="33" cy="22" r="1.5" fill="currentColor"/>
    <rect x="13" y="59" width="26" height="15" rx="3" fill="var(--background)"/>
    <path d="M18 64h8m-8 5h5"/>
    <circle cx="33" cy="67" r="1.5" fill="currentColor"/>
    <rect x="48" y="14" width="26" height="15" rx="3" fill="var(--background)"/>
    <path d="M53 19h8m-8 5h5"/>
    <circle cx="68" cy="22" r="1.5" fill="currentColor"/>
    <rect x="48" y="59" width="26" height="15" rx="3" fill="var(--background)"/>
    <path d="M53 64h8m-8 5h5"/>
    <circle cx="68" cy="67" r="1.5" fill="currentColor"/>
    <path d="M26 29v9h17v14H26v7m35-30v9H43m18 21v-7H43M43 45h42m-6-5 6 5-6 5"/>
    <path d="M105 62a13 13 0 0 1-2-26 19 19 0 0 1 37-1 14 14 0 0 1-2 27Z" fill="var(--background)"/>
    <rect x="108" y="40" width="27" height="16" rx="3" fill="currentColor"/>
    <path d="M114 45h10m-10 5h6" stroke="var(--background)"/>
  </>),
  "student-web-csr": (<>
    <rect x="17" y="18" width="89" height="55" rx="3" fill="var(--background)"/>
    <path d="M17 31h89M24 24h2m5 0h2m5 0h2M27 39h21v25H27zM56 39h39v9H56zM56 55h24m-24 7h16"/>
    <rect x="86" y="42" width="57" height="34" rx="3" fill="currentColor"/>
    <path d="M100 53l-7 6 7 6m28-12 7 6-7 6m-10-12-7 16" stroke="var(--background)" strokeWidth="2"/>
  </>),
  "data-pipeline": (<>
    <rect x="13" y="18" width="24" height="11" rx="3" fill="var(--background)"/>
    <path d="M18 23.5h12"/>
    <rect x="13" y="39" width="24" height="11" rx="3" fill="var(--background)"/>
    <path d="M18 44.5h12"/>
    <rect x="13" y="60" width="24" height="11" rx="3" fill="var(--background)"/>
    <path d="M18 65.5h12"/>
    <path d="M38 24h10l14 19M38 45h24M38 66h10l14-19M86 45h22m-6-5 6 5-6 5"/>
    <path fill="currentColor" d="M56 26h37L80 45v12l-11 7V45Z"/>
    <path d="M65 32h19" stroke="var(--background)"/>
    <path fill="var(--background)" d="M113 28v34c0 9 33 9 33 0V28Z"/>
    <ellipse cx="129.5" cy="28" rx="16.5" ry="6" fill="var(--background)"/>
    <path d="M113 39c0 8 33 8 33 0M113 50c0 8 33 8 33 0"/>
  </>),
  "k8s-monitoring": (<>
    <rect x="17" y="23" width="78" height="47" rx="3" fill="var(--background)"/>
    <path d="M27 34h9m6 0h23M27 45h18m6 0h23M27 56h7m6 0h22M97 46h9"/>
    <circle cx="113" cy="41" r="21" fill="var(--background)"/>
    <path d="M128 56l15 15m-45-28h7l5-12 7 21 4-9h7"/>
    <path strokeWidth="4" d="M132 60l11 11"/>
    <circle cx="84" cy="34" r="2" fill="currentColor"/>
    <circle cx="84" cy="45" r="2" fill="currentColor"/>
    <circle cx="84" cy="56" r="2" fill="currentColor"/>
  </>),
}

export function ProjectSketch({ slug }: { slug: string }) {
  const drawing = sketches[slug]
  if (!drawing) return null
  return (
    <svg aria-hidden="true" viewBox="0 0 160 90" fill="none" stroke="currentColor"
      strokeWidth={1.45} strokeLinecap="round" strokeLinejoin="round"
      className="col-start-2 row-start-2 aspect-[1.56] w-full self-center rounded-md border bg-muted/30 text-foreground/85 transition-colors group-hover:border-foreground/30 @min-[21rem]/about:row-end-4 @min-[30rem]/about:row-start-1 @min-[30rem]/about:row-end-5 @min-[30rem]/about:rounded-lg"
      style={{ backgroundImage: "radial-gradient(var(--border) .8px, transparent .9px)", backgroundSize: "10px 10px" }}>
      {drawing}
    </svg>
  )
}
