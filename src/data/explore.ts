import type { TopicSlug } from './topics';

export interface ExploreStep {
  topic: TopicSlug;
  /** What happens to the wave in this step. */
  title: string;
  /** Why, and what to try. */
  text: string;
}

/** The eleven experiments as one story: a wave is made, sent and listened to, and then the parts themselves get better. */
export const CHAPTERS: { title: string; text: string; steps: ExploreStep[] }[] = [
  {
    title: 'Make a wave',
    text: 'Every radio, radar and terahertz camera begins with a wave made on a chip.',
    steps: [
      { topic: 'vco', title: 'Start with a wave', text: 'An oscillator makes the wave, and a voltage sets how fast it swings. Turn the knob and the rings squeeze together. Then add noise and see how a faint signal beside it drowns.' },
      { topic: 'frequency-multiplier', title: 'Make it faster', text: 'Beyond a few hundred gigahertz a transistor can no longer swing by itself. So we take a slower wave and bend it, until a faster one is hidden inside. Each bend adds one.' },
      { topic: 'power-amplifier', title: 'Make it stronger', text: 'A fresh wave is weak. A power amplifier makes it strong, but if you push too hard, the message breaks. Find the point where it reaches furthest.' },
    ],
  },
  {
    title: 'Send it off',
    text: 'Now the wave leaves the chip.',
    steps: [
      { topic: 'antenna', title: 'Let it go', text: 'An antenna hands the wave over to the air. The faster the wave swings, the smaller the antenna may be, until sixteen of them fit on a fingertip and steer the beam together.' },
      { topic: '6g', title: 'See how far it gets', text: 'Distance, air and rain each take their share, and every frequency fares differently. Slide the band across the spectrum and watch which houses of the city keep their light.' },
    ],
  },
  {
    title: 'Listen to what comes back',
    text: 'A wave that has met something carries news of it.',
    steps: [
      { topic: 'mm-wave-radar', title: 'Tell two things apart', text: 'A radar hears an echo from every object. When two stand close together, their echoes melt into one, unless the radar sweeps over more frequencies. This is its eye test.' },
      { topic: 'terahertz', title: 'Look into a box', text: 'Terahertz waves go through cardboard and stop in water. That is enough to find out who is hiding in a closed box.' },
      { topic: 'terahertz-imaging', title: 'Read a closed letter', text: 'The shorter the wave, the finer the print it can read. Raise the frequency until the last line of the letter gives in.' },
      { topic: 'sensors', title: 'Find out where it came from', text: 'Four sensors hear the same sound, each a little later than the other. Run time backwards, and their circles meet where it began.' },
    ],
  },
  {
    title: 'Build the next chip',
    text: 'All of this rests on transistors, and on people who find the right values for each part.',
    steps: [
      { topic: 'new-transistors', title: 'Turn the tap off', text: 'A transistor is a switch that never closes completely, and the drops add up to heat. We simulate a new kind that shuts at a much lower voltage.' },
      { topic: 'ai-circuit-design', title: 'Let a machine try', text: 'Two coils decide how much this amplifier amplifies. You have five guesses, and so does a machine that has studied other circuits. How many must it have seen to beat you?' },
    ],
  },
];

export const STEPS: ExploreStep[] = CHAPTERS.flatMap((c) => c.steps);
