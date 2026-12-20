import { pics } from './lib';
export function Scene({ run, activate, label }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={'stage ' + (run ? 'reading' : '')}
      onClick={activate}
    >
      <svg
        viewBox="0 0 1254 1254"
        role="img"
        aria-label="Una persona acerca su teléfono a la tarjeta NFC de Café Meridiano en la mesa 07. La carta aparece en la pantalla."
      >
        <defs>
          <clipPath id="hand">
            <path d="M426 385 Q422 331 479 307 L719 225 Q787 205 811 257 L891 466 L900 490 Q897 470 910 461 Q923 449 940 467 Q966 493 998 506 Q1020 518 1046 547 Q1117 603 1155 669 Q1190 720 1254 773 V1254 H1084 Q1080 1216 1095 1162 L816 1254 H752 L723 1201 L613 905 Q539 873 529 855 Q517 822 560 799 L501 626 L490 602 L486 600 L462 540 L466 536 L457 512 L451 501 L443 480 L446 477 Z" />
          </clipPath>
          <clipPath id="screen">
            <path d="M451 410 Q426 342 482 324 L719 244 Q781 224 801 282 L1097 1039 Q1124 1106 1061 1121 L810 1201 Q744 1220 727 1166 Z" />
          </clipPath>
          <radialGradient id="shade">
            <stop stopColor="#152925" stopOpacity=".35" />
            <stop offset="1" stopColor="#0a1c18" stopOpacity=".85" />
          </radialGradient>
        </defs>
        <image href={pics.table} width="1254" height="1254" />
        <image
          href={pics['Firma-Blanco']}
          x="223"
          y="745"
          width="152"
          height="23"
          opacity=".88"
          transform="rotate(-8 223 745)"
        />
        <g fill="none" stroke="#ffdf93" strokeWidth="4" className="ping">
          {[0, 1, 2].map((i) => (
            <circle key={i} cx="448" cy="602" r="52" style={{ animationDelay: i * 0.19 + 's' }} />
          ))}
        </g>
        <g className="device">
          <g clipPath="url(#hand)">
            <image href={pics.scene} width="1254" height="1254" />
          </g>
          <g clipPath="url(#screen)">
            <g transform="matrix(1 -.32 .36 1 426 344)">
              <g fill="#ede5d6" fontSize="15" fontFamily="DM" fontWeight="560" textAnchor="middle">
                {[
                  [94, 642, 'Yogur y granola'],
                  [278, 642, 'Sándwiches'],
                  [96, 834, 'Pastelería'],
                  [285, 834, 'Bebidas'],
                ].map(([x, y, t]) => (
                  <g key={t}>
                    <rect x={x - 86} y={y - 30} width="172" height="54" rx="8" />
                    <text x={x} y={y + 1} fill="#163c30">
                      {t}
                    </text>
                  </g>
                ))}
              </g>
            </g>
            <g className="lockscreen">
              <g transform="matrix(1 -.32 .36 1 426 344)">
                <image
                  href={pics[8]}
                  x="-24"
                  y="-10"
                  width="460"
                  height="920"
                  preserveAspectRatio="xMidYMid slice"
                />
                <rect x="-20" y="-20" width="500" height="940" fill="url(#shade)" />
                <rect x="136" y="12" width="108" height="29" rx="16" fill="#0a0c0b" />
                <text
                  x="187"
                  y="164"
                  textAnchor="middle"
                  fontFamily="DM"
                  fill="#fffcf2"
                  fontSize="94"
                  fontWeight="530"
                >
                  11:24
                </text>
                <rect x="129" y="860" width="132" height="5" rx="2.5" fill="white" />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </button>
  );
}
