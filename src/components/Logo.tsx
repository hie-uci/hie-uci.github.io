const CHIP =
  'M64 56H192A8 8 0 0 1 200 64V192A8 8 0 0 1 192 200H64A8 8 0 0 1 56 192V64A8 8 0 0 1 64 56ZM80 80V176H176V80ZM72 32h16v24h-16zM104 32h16v24h-16zM136 32h16v24h-16zM168 32h16v24h-16zM72 200h16v24h-16zM104 200h16v24h-16zM136 200h16v24h-16zM168 200h16v24h-16z';
const WAVES_AND_DIE =
  'M19.5 64A126 126 0 0 0 19.5 192L38.4 180.8A104 104 0 0 1 38.4 75.2ZM236.5 64A126 126 0 0 1 236.5 192L217.6 180.8A104 104 0 0 0 217.6 75.2ZM96 96h64v64h-64z';
const H_AND_E =
  'M-232 32h64v120h80v-120h64v304h-64v-128h-80v128h-64zM488 32V88H368A24 24 0 0 0 344 112V156H472V212H344V256A24 24 0 0 0 368 280H488V336H360A80 80 0 0 1 280 256V112A80 80 0 0 1 360 32Z';

interface LogoProps {
  className?: string;
  /** Only the chip between its waves, where there is no room for the letters. */
  mark?: boolean;
  /** What a screen reader says. Leave it out where the link or the text around it already names the lab. */
  label?: string;
}

/** The lab's logo: a chip as the dot of the i. Drawn in code, so it is sharp at any size and follows the theme. */
export default function Logo({ className, mark = false, label }: LogoProps) {
  return (
    <svg
      viewBox={mark ? '0 32 256 192' : '-232 32 720 304'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <path d={CHIP} fillRule="evenodd" className="fill-eng-blue dark:fill-white" />
      <path d={WAVES_AND_DIE} className="fill-uci-gold" />
      {!mark && (
        <>
          <path d={H_AND_E} className="fill-uci-blue dark:fill-[#38bdf8]" />
          <path d="M96 240h64v96h-64z" className="fill-uci-gold" />
        </>
      )}
    </svg>
  );
}
