export type PubType = 'journal' | 'conference' | 'preprint' | 'patent' | 'talk';

export interface Publication {
  /** Set on papers that another page points at; see getPublication. */
  id?: string;
  authors: string;
  title: string;
  venue: string;
  year: number;
  type: PubType;
  highlight?: string; // e.g. "Best Student Paper Nominee"
  status?: string; // e.g. "Under Review"
  link?: string; // DOI or publisher URL
}

export const publications: Publication[] = [
  // ===== SELECTED JOURNAL PUBLICATIONS (22) =====
  // #25
  { id: 'jsteap26-layout', authors: 'Y. Huang, H. R. Aghasi', title: 'AI-Assisted Radio-Frequency and mm-Wave Layout Using Electromagnetic Surrogates and Frequency-Adaptive Rules', venue: 'IEEE JSTEAP', year: 2026, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/11647306' },
  // #24
  { id: 'apl26-mote2', authors: 'M. Berahman, A. Montazar, Y. Huang, H. Aghasi', title: 'Gigahertz frequency mixing and multiplication in an all-van der Waals ambipolar MoTe2 transistor', venue: 'Applied Physics Letters', year: 2026, type: 'journal', status: 'Published', link: 'https://pubs.aip.org/aip/apl/article/128/25/253504/3396329' },
  // #23
  { id: 'tmtt26-mimo', authors: 'X. Liu, Z. Zhang and H. Aghasi', title: 'A 25/75 GHz 2TX-4RX FMCW Radar Transceiver Utilizing Non-uniform Linear Arrays and Phase Dithering to Achieve 5.1° Angular Resolution', venue: 'IEEE TMTT', year: 2026, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/11483145' },
  // #22
  { id: 'jssc26-pa', authors: 'M. H. Maktoomi, X. Liu, H. R. Aghasi', title: 'A 19-dBm 110–142-GHz CMOS Power Amplifier With Device-Centric Power Boosting and Dual-Coupled Slotline Combiner', venue: 'IEEE JSSC', year: 2026, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/11389191' },
  // #20
  { id: 'arxiv25-supervised', authors: 'A. Mehradfar, X. Zhao, Y. Niu, S. Babakniya, M. Alesheikh, H. R. Aghasi, S. Avestimehr', title: 'Supervised Learning for Analog and RF Circuit Design: Benchmarks and Comparative Insights', venue: 'arXiv:2501.11839', year: 2025, type: 'preprint', link: 'https://arxiv.org/abs/2501.11839' },
  // #18
  { id: 'commseng25-subthz', authors: 'J. Gruber, H. Alotaibi, A. Tabatabavakili, L. Chen, H. R. Aghasi, S. M. H. Naghavi, E. Afshari', title: 'Sub-THz Communication Systems: Pushing the Capabilities of Silicon', venue: 'Communications Engineering', year: 2025, type: 'journal', status: 'Published', link: 'https://www.nature.com/articles/s44172-025-00545-9' },
  // #17
  { id: 'mwtl25-force', authors: 'A. Montazar, X. Liu, Z. Zhang, H. R. Aghasi', title: 'A Hybrid CMOS-Polyimide Adaptive Force Radiometric Array with 3-5 GHz Wireless Connectivity', venue: 'IEEE MWTL', year: 2025, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/10969567' },
  // #16
  { id: 'tnano25-ptsse', authors: 'M. Berahman, H. R. Aghasi', title: 'Tunneling Field Effect Transistors Based on Janus Monolayer PtSSe', venue: 'IEEE TNANO', year: 2025, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/11082011' },
  // #15
  { id: 'jssc25-fmcw', authors: 'X. Liu, M. Maktoomi, M. Alesheikh, P. Heydari, H. R. Aghasi', title: 'A CMOS 49-63-GHz Phase-Locked Stepped-Chirp FMCW Radar Transceiver', venue: 'IEEE JSSC', year: 2025, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/10964133' },
  // #14
  { id: 'jssc25-vco', authors: 'H. R. Aghasi, X. Liu, M. Tavakoli Taba, A. Tabatabavakili, E. Afshari', title: 'Broadband Harmonic-Assisted Power and Efficiency Enhancement in a 174-232 GHz SiGe Voltage-Controlled Oscillator', venue: 'IEEE JSSC', year: 2025, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/10758425' },
  // #13
  { id: 'tcas2-24-class-d', authors: 'X. Liu, B. Moradi, H. R. Aghasi', title: 'A Single-Switch 3.1-4.7 GHz 194.52-dB FoM Class-D VCO with 495 μW Power Consumption', venue: 'IEEE TCAS-II', year: 2024, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/10543114' },
  // #12
  { id: 'tcas1-24-vco', authors: 'B. Moradi, X. Liu, H. R. Aghasi', title: 'A 76-82 GHz VCO in 65 nm CMOS With 189.3 dBc/Hz PN FOM and -0.6 dBm Harmonic Power for mm-Wave FMCW Applications', venue: 'IEEE TCAS-I', year: 2024, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/document/10296176' },
  // #11
  { id: 'access23-antenna', authors: 'H. Maktoomi, S. Saadat, O. Momeni, P. Heydari, H. R. Aghasi', title: 'Broadband Antenna Design for Terahertz Communication Systems', venue: 'IEEE Access', year: 2023, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/10056150' },
  // #10
  { id: 'tap22-patch', authors: 'H. Maktoomi, Z. Wang, H. Wang, S. Saadat, P. Heydari, H. R. Aghasi', title: 'A Sub-Terahertz Wideband Stacked-Patch Antenna on a Flexible Printed Circuit for 6G Applications', venue: 'IEEE TAP', year: 2022, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/9810798' },
  // #9
  { id: 'commag20-radar', authors: 'H. R. Aghasi, P. Heydari', title: 'Millimeter-Wave Radars-on-Chip Enabling Next Generation Cyberphysical Infrastructures', venue: 'IEEE Communications Magazine', year: 2020, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/9311904' },
  // #8
  { id: 'apr20-thz', authors: 'H. R. Aghasi, S. M. H. Naghavi, M. Tavakoli Taba, M. A. Aseeri, A. Cathelin, E. Afshari', title: 'Terahertz Electronics: Application of Wave Propagation and Nonlinear Processes', venue: 'Applied Physics Reviews', year: 2020, type: 'journal', status: 'Published', link: 'https://pubs.aip.org/aip/apr/article-abstract/7/2/021302/124062' },
  // #7
  { id: 'sscl18-osc', authors: 'H. R. Aghasi, E. Afshari', title: 'An 88 GHz Compact Fundamental Oscillator with 19.4% DC-to-RF Efficiency and 7.5 dBm Output Power in 130 nm SiGe BiCMOS', venue: 'IEEE SSCL', year: 2018, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/8490693' },
  // #6
  { id: 'jssc17-quadrupler', authors: 'H. R. Aghasi, A. Cathelin, E. Afshari', title: 'A 0.92-THz SiGe Power Radiator Based on a Nonlinear Theory for Harmonic Generation', venue: 'IEEE JSSC', year: 2017, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/7819530' },
  // #5
  { id: 'tnano16-asl', authors: 'H. R. Aghasi, R. M. Iraei, A. Naeemi, E. Afshari', title: 'Smart Detector Cell: A Scalable All-Spin Circuit for Low Power Non-Boolean Pattern Recognition', venue: 'IEEE TNANO', year: 2016, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/7407630' },
  // #4
  { id: 'jssc15-tx', authors: 'R. Han, C. Jiang, A. Mostajeran, M. Emadi, H. R. Aghasi, H. Sherry, A. Cathelin, E. Afshari', title: 'A SiGe Terahertz Heterodyne Imaging Transmitter with 3.3 mW Radiated Power and Fully-Integrated Phase-Locked Loop', venue: 'IEEE JSSC', year: 2015, type: 'journal', status: 'Published', link: 'https://doi.org/10.1109/JSSC.2015.2471847' },
  // #3
  { id: 'mwcl15-neg-l', authors: 'S. Saadat, H. R. Aghasi, E. Afshari, H. Mosallaei', title: 'Low-Power Negative Inductance Integrated Circuits for GHz Applications', venue: 'IEEE MWCL', year: 2015, type: 'journal', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/7004068' },
  // #2
  { id: 'eurasip11-loc', authors: 'H. R. Aghasi, H. Amindavar, A. Aghasi', title: 'A Hybrid Global Minimization Scheme for Accurate Source Localization in Sensor Networks', venue: 'EURASIP JASP', year: 2011, type: 'journal', status: 'Published', link: 'https://link.springer.com/article/10.1186/1687-6180-2011-81' },
  // #1
  { id: 'ijcee12-loc', authors: 'H. R. Aghasi, M. Hashemi, B. H. Khalaj', title: 'A Source Localization Based on Signal Attenuation and Time Delay Estimation in Sensor Networks', venue: 'IJCEE', year: 2012, type: 'journal', status: 'Published', link: 'https://doi.org/10.7763/IJCEE.2012.V4.498' },

  // ===== SELECTED CONFERENCE PUBLICATIONS (22) =====
  // #1
  { id: 'rfic26-pmcw', authors: 'Z. Zhang, X. Liu, Y. Huang, H. Aghasi', title: 'A Doppler-Assisted 76 GHz PMCW Radar with Meter-Scale Unambiguous Range and μm-Scale Range Accuracy', venue: 'IEEE RFIC', year: 2026, type: 'conference', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/11602168' },
  // #2
  { id: 'iscas26-synthesis', authors: 'Y. Huang, A. Mehradfar, S. Avestimehr, H. R. Aghasi', title: 'EM-Aware Physical Synthesis: Neural Inductor Modeling and Intelligent Placement & Routing for RF Circuits', venue: 'IEEE ISCAS', year: 2026, type: 'conference', status: 'Published', link: 'https://ieeexplore.ieee.org/abstract/document/11562320' },
  // #3
  { id: 'rww26-pa', authors: 'M. H. Maktoomi, X. Liu, H. R. Aghasi', title: 'A 19 dBm 110–142 GHz Power Amplifier Employing an Enhanced-Power Cascode and 4-Way Dual-Coupled Combiner in 65-nm CMOS', venue: 'IEEE RWW (PAWR)', year: 2026, type: 'conference', highlight: 'Best Student Paper Award nominee', link: 'https://doi.org/10.1109/PAWR69496.2026.11408619' },
  // #4
  { id: 'radarconf25-beam', authors: 'A. Ding, Y. Huang, S. Jeong, X. Liu, H. R. Aghasi, M. Imani', title: 'Attention-Based Cognitive Beam Steering for 24 GHz FMCW Radar Systems', venue: 'IEEE RadarConf', year: 2025, type: 'conference', highlight: 'Best Student Paper Award nominee (Krakow, Poland)', link: 'https://ieeexplore.ieee.org/abstract/document/11204903' },
  // #5
  { id: 'neurips25-falcon', authors: 'A. Mehradfar, X. Zhao, Y. Huang, E. Ceyani, Y. Yang, S. Han, H. R. Aghasi, S. Avestimehr', title: 'FALCON: An ML Framework for Fully Automated Layout-Constrained Analog Circuit Design', venue: 'NeurIPS', year: 2025, type: 'conference', link: 'https://openreview.net/forum?id=HUUQmnwUIx' },
  // #6
  { id: 'apwc25-ml', authors: 'H. R. Aghasi', title: 'Data-Efficient Supervised Learning for RF and mm-Wave Circuit Design: Techniques, Challenges, and Benefits', venue: 'IEEE APWC', year: 2025, type: 'conference', highlight: 'Invited Talk', link: 'https://ieeexplore.ieee.org/document/11190414' },
  // #7
  { authors: 'A. Montazar, X. Liu, Z. Zhang, H. R. Aghasi', title: 'A Hybrid CMOS-Polyimide Adaptive Force Radiometric Array with 3-5 GHz Wireless Connectivity', venue: 'IEEE IMS', year: 2025, type: 'conference' },
  // #8
  { id: 'aps25-leaky', authors: 'M. Alesheikh, S. Saadat, A. Montazar, H. R. Aghasi', title: 'A 55-65 GHz Half-Width Leaky Wave Antenna with Linear Beam-Steering Profile for Monostatic FMCW Radars', venue: 'IEEE APS', year: 2025, type: 'conference', link: 'https://ieeexplore.ieee.org/document/11266191' },
  // #9
  { id: 'aps25-curvature', authors: 'M. Alesheikh, S. Saadat, H. R. Aghasi', title: 'Feasibility Study of Curvature Effect in Flexible Antenna Arrays for 2-Dimensional Beam Alignment of 6G Wireless Systems', venue: 'IEEE APS', year: 2025, type: 'conference', link: 'https://doi.org/10.1109/AP-S/CNC-USNC-URSI55537.2025.11265965' },
  // #10
  { id: 'ml4ps24-aicircuit', authors: 'A. Mehradfar, X. Zhao, Y. Niu, S. Babakniya, M. Alesheikh, H. R. Aghasi, S. Avestimehr', title: 'AICircuit: A Multi-Level Dataset and Benchmark for AI-Driven Analog Integrated Circuit Design', venue: 'NeurIPS ML4PS Workshop', year: 2024, type: 'conference', link: 'https://ml4physicalsciences.github.io/2024/files/NeurIPS_ML4PS_2024_156.pdf' },
  // #11
  { id: 'aps24-leaky', authors: 'M. Alesheikh, M. Maktoomi, S. Saadat, H. R. Aghasi', title: 'An Electronically Tunable 28-34 GHz 2-D Steerable Leaky Wave Antenna', venue: 'IEEE APS', year: 2024, type: 'conference', link: 'https://doi.org/10.1109/AP-S/INC-USNC-URSI52054.2024.10686419' },
  // #12
  { id: 'esscirc23-fmcw', authors: 'X. Liu, M. Maktoomi, M. Alesheikh, P. Heydari, H. R. Aghasi', title: 'A 49-63 GHz Phase-Locked FMCW Radar Transceiver for High Resolution Applications', venue: 'ESSCIRC', year: 2023, type: 'conference', link: 'https://ieeexplore.ieee.org/abstract/document/10268798' },
  // #13
  { id: 'icml23-threshold', authors: 'D. Krylov, P. Khajeh, J. Ouyang, T. Reeves, T. Liu, H. Ajmal, H. R. Aghasi, R. Fox', title: 'Learning to Design Analog Circuits to Meet Threshold Specifications', venue: 'ICML', year: 2023, type: 'conference', link: 'https://openreview.net/forum?id=38W1BXgAqx' },
  // #14
  { id: 'globecom22-adc', authors: 'F. Shirani, H. R. Aghasi', title: 'Quantifying the Capacity Gains in Coarsely Quantized SISO Systems with Nonlinear Analog Operators', venue: 'IEEE Globecom Workshops', year: 2022, type: 'conference', link: 'https://ieeexplore.ieee.org/abstract/document/10008530' },
  // #15
  { id: 'isit22-mimo', authors: 'F. Shirani, H. R. Aghasi', title: 'MIMO Systems with One-Bit ADCs: Capacity Gains Using Nonlinear Analog Operations', venue: 'IEEE ISIT', year: 2022, type: 'conference', link: 'https://ieeexplore.ieee.org/abstract/document/9834405' },
  // #16
  { id: 'rfic22-vco', authors: 'B. Moradi, X. Liu, M. Green, H. R. Aghasi', title: 'A Compact CMOS 76-82 GHz Super-Harmonic VCO with 189 dBc/Hz FoM Operating Based on Harmonic-Assisted ISF Manipulation', venue: 'IEEE RFIC', year: 2022, type: 'conference', link: 'https://ieeexplore.ieee.org/abstract/document/9863140' },
  // #17
  { id: 'aps21-patch', authors: 'H. Maktoomi, Z. Wang, H. Wang, S. Saadat, P. Heydari, H. R. Aghasi', title: 'A GSG-Excited Ultra-Wideband 103-147 GHz Stacked Patch Antenna on Flexible Printed Circuit', venue: 'IEEE APS', year: 2021, type: 'conference', link: 'https://doi.org/10.1109/APS/URSI47566.2021.9703720' },
  // #18
  { id: 'cicc19-imaging', authors: 'A. Mostajeran, H. R. Aghasi, S. M. H. Naghavi, E. Afshari', title: 'Fully Integrated Solutions for High Resolution Terahertz Imaging', venue: 'IEEE CICC', year: 2019, type: 'conference', link: 'https://doi.org/10.1109/CICC.2019.8780262' },
  // #19
  { id: 'nanocom17-thz', authors: 'H. R. Aghasi, E. Afshari', title: 'Power-Efficient Terahertz Communication Circuits', venue: 'ACM NANOCOM', year: 2017, type: 'conference', link: 'https://dl.acm.org/citation.cfm?id=3122844' },
  // #20
  { id: 'esscirc16-doubler', authors: 'H. R. Aghasi, E. Afshari', title: 'Design of Broadband mm-Wave and THz Frequency Doublers', venue: 'ESSCIRC', year: 2016, type: 'conference', link: 'https://ieeexplore.ieee.org/abstract/document/7598318' },
  // #21
  { id: 'isscc15-tx', authors: 'R. Han, C. Jiang, A. Mostajeran, M. Emadi, H. R. Aghasi, H. Sherry, A. Cathelin, E. Afshari', title: 'A 320 GHz Phase-Locked Transmitter with 3.3 mW Radiated Power and 22.5 dBm EIRP for Heterodyne THz Imaging Systems', venue: 'IEEE ISSCC', year: 2015, type: 'conference', link: 'https://doi.org/10.1109/ISSCC.2015.7063118' },
  // #22
  { id: 'ict11-loc', authors: 'H. R. Aghasi, M. Hashemi, B. H. Khalaj', title: 'Source Localization Through Adaptive Signal Attenuation Model and Time Delay Estimation', venue: 'IEEE ICT', year: 2011, type: 'conference', link: 'https://doi.org/10.1109/CTS.2011.5898908' },

  // ===== PENDING PATENTS AND INVENTIONS (2) =====
  { authors: 'A. Montazar, X. Liu, H. R. Aghasi', title: 'Hybrid CMOS-Polyimide Force Radiometric Array with GHz Wireless Link', venue: 'US Patent', year: 2025, type: 'patent' },
  { authors: 'H. R. Aghasi, P. Heydari', title: 'Integrated Wideband Stepped-Chirp Radar Sensor', venue: 'US Patent', year: 2022, type: 'patent' },

  // ===== INVITED PRESENTATIONS AND TALKS (17) =====
  { authors: 'H. R. Aghasi', title: 'IEEE Optical Interconnects and Packaging Conference', venue: 'Fort Collins', year: 2025, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'University of Michigan', venue: 'Ann Arbor', year: 2025, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'University of Washington', venue: 'Seattle', year: 2024, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'IEEE RFIC Symposium', venue: '', year: 2022, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'MaxLinear Inc.', venue: 'Carlsbad, CA', year: 2020, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Intel Corporation', venue: 'Hillsboro, OR', year: 2019, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'University of California, Irvine', venue: '', year: 2019, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Acacia Communications', venue: 'Holmdel, NJ', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Nokia Bell Labs', venue: 'Murray Hill, NJ', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Anokiwave Inc.', venue: 'Billerica, MA', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Integrated Device Technology (IDT)', venue: 'San Diego, CA', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Qualcomm Inc.', venue: 'San Diego, CA', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'University of Michigan School of Medicine', venue: 'Ann Arbor', year: 2018, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Goodix Technology Inc.', venue: 'Irvine, CA', year: 2017, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Analog Photonics Inc.', venue: 'Boston, MA', year: 2017, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'University of Massachusetts', venue: 'Amherst, MA', year: 2017, type: 'talk' },
  { authors: 'H. R. Aghasi', title: 'Cornell University – EDS Seminar Series', venue: 'Ithaca, NY', year: 2016, type: 'talk' },
];

/** The paper with this id. A wrong id fails the build instead of leaving a hole in a page. */
export function getPublication(id: string): Publication {
  const paper = publications.find((p) => p.id === id);
  if (!paper) throw new Error(`No publication has the id "${id}"; add it in src/data/publications.ts.`);
  return paper;
}
