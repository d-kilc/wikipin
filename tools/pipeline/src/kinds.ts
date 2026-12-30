/**
 * What makes a good round, by Wikidata's classes. Ordinary towns are missing on purpose: most of
 * their categories only say when they were founded. So are countries, rivers, mountain ranges and
 * deserts, because one point on the map can't stand for them.
 */
export const KINDS = {
  ruin: { 'archaeological site': 'Q839954', 'ghost town': 'Q74047' },
  battle: { battle: 'Q178561' },
  event: {
    disaster: 'Q3839081',
    conference: 'Q625994',
    treaty: 'Q131569',
    expedition: 'Q2401485',
    'nuclear weapons test': 'Q210112',
    shipwreck: 'Q852190',
  },
  stronghold: { castle: 'Q23413', fortification: 'Q57821', prison: 'Q40357' },
  building: {
    lighthouse: 'Q39715',
    tower: 'Q12518',
    palace: 'Q16560',
    bridge: 'Q12280',
    museum: 'Q33506',
    mausoleum: 'Q162875',
    statue: 'Q179700',
  },
  sanctuary: {
    temple: 'Q44539',
    monastery: 'Q44613',
    cathedral: 'Q2977',
    mosque: 'Q32815',
  },
  nature: {
    volcano: 'Q8072',
    cave: 'Q35509',
    waterfall: 'Q34038',
    'impact crater': 'Q55818',
  },
  island: { island: 'Q23442', micronation: 'Q188443' },
  science: {
    observatory: 'Q62832',
    spaceport: 'Q194188',
    'power station': 'Q159719',
    'research station': 'Q195339',
    dam: 'Q12323',
  },
  leisure: {
    'amusement park': 'Q194195',
    'music festival': 'Q868557',
    stadium: 'Q483110',
  },
} as const;

export type Kind = keyof typeof KINDS;
