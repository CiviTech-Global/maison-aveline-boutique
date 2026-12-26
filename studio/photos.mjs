// Every photograph on the site: where it comes from and how it is cropped.
// A crop is [centre x, centre y, width], as fractions of the picture's width and height. Product pictures are always 3:4.
// Without a crop, the largest 3:4 area is used, placed by the centre given in `at`.
const p = (file, crop, at = [.5, .5]) => ({ file, crop, at });
export const PRODUCT = {
  // outerwear
  'officer-1': p('u185', null, [.5, .55]), 'officer-2': p('u186', null, [.5, .55]), 'officer-3': p('u017', null, [.5, .5]), 'officer-4': p('u185', [.44, .36, .5]),  'drift-1': p('u157', null, [.5, .6]), 'drift-2': p('u157', [.56, .5, .56]),
  'shearling-1': p('u160', null, [.5, .5]), 'shearling-2': p('u160', [.5, .45, .6]), 'pelt-1': p('u106', null, [.5, .5]), 'pelt-2': p('u106', [.5, .5, .62]),
  'signal-1': p('u026', null, [.5, .55]), 'signal-2': p('u026', [.5, .72, .56]), 'manta-1': p('u189', null, [.5, .5]), 'manta-2': p('u189', [.36, .42, .34]),
  'crumple-1': p('u158', null, [.5, .55]), 'crumple-2': p('u158', [.6, .74, .7]), 'transit-1': p('u197', null, [.5, .55]), 'transit-2': p('u197', [.47, .42, .52]),
  'interval-1': p('u111', null, [.5, .55]), 'interval-2': p('u111', [.5, .78, .8]), 'gust-1': p('u109', null, [.5, .5]), 'gust-2': p('u109', [.46, .5, .42]),  'ulster-1': p('u155', null, [.5, .62]), 'ulster-2': p('u155', [.47, .66, .5]),  'scale-2': p('u194', [.5, .82, .58]), 'half-1': p('u102', null, [.5, .5]), 'half-2': p('u102', [.52, .38, .56]), 'hide-1': p('u195', null, [.45, .5]), 'hide-2': p('u032', null, [.55, .5]),
  'low-1': p('u099', null, [.5, .55]), 'low-2': p('u099', [.6, .42, .5]), 'warden-1': p('u033', null, [.45, .5]), 'warden-2': p('u033', [.47, .42, .28]), 'scale-1': p('u194', [.54, .76, .92]),
  // dresses
  'arterial-1': p('u134', null, [.5, .5]), 'arterial-2': p('u134', [.5, .36, .56]), 'ruff-1': p('u133', null, [.5, .5]), 'ruff-2': p('u133', [.55, .42, .56]), 'lattice-1': p('u015', null, [.5, .5]), 'lattice-2': p('u015', [.56, .6, .56]),
  'bolt-1': p('u023', null, [.5, .55]), 'bolt-2': p('u042', null, [.5, .5]), 'bolt-3': p('u042', [.5, .38, .46]), 'lacquer-1': p('u024', null, [.5, .5]), 'lacquer-2': p('u024', [.5, .62, .52]),
  'nocturne-1': p('u046', null, [.5, .5]), 'nocturne-2': p('u046', [.5, .42, .5]), 'mercury-1': p('u052', null, [.5, .55]), 'mercury-2': p('u052', [.54, .42, .5]), 'flare-1': p('u144', null, [.5, .55]), 'flare-2': p('u144', [.5, .48, .5]),
  'tieback-1': p('u165', null, [.5, .5]), 'tieback-2': p('u165', [.55, .66, .62]), 'pool-1': p('u163', null, [.6, .6]), 'pool-2': p('u163', [.58, .58, .56]),
  // tailoring
  'long-1': p('u191', null, [.5, .5]), 'long-2': p('u191', [.52, .34, .62]), 'wide-1': p('u147', null, [.5, .5]), 'wide-2': p('u147', [.6, .28, .66]), 'redroom-1': p('u101', null, [.5, .5]), 'redroom-2': p('u101', [.5, .36, .5]),
  'static-1': p('u182', null, [.5, .5]), 'static-2': p('u182', [.5, .36, .56]), 'plain-1': p('u183', null, [.5, .5]), 'plain-2': p('u183', [.5, .32, .5]), 'pleat-1': p('u125', null, [.5, .55]), 'pleat-2': p('u125', [.46, .7, .56]), 'set-1': p('u179', null, [.5, .55]), 'set-2': p('u179', [.52, .45, .46]), 'chrome-1': p('u049', null, [.5, .5]), 'chrome-2': p('u049', [.5, .4, .6]),
  // tops and skirts
  'corset-1': p('u020', null, [.5, .5]), 'corset-2': p('u020', [.5, .62, .56]), 'line-1': p('u045', null, [.5, .55]), 'line-2': p('u045', [.55, .72, .6]), 'liquid-1': p('u143', null, [.5, .5]), 'liquid-2': p('u143', [.5, .6, .56]),
  'column-1': p('u126', null, [.5, .55]), 'column-2': p('u126', [.52, .68, .52]), 'mock-1': p('u154', null, [.5, .5]), 'mock-2': p('u154', [.55, .68, .62]), 'overshirt-1': p('u146', null, [.5, .5]), 'overshirt-2': p('u193', null, [.5, .55]), 'seam-1': p('u164', null, [.5, .4]),
  // streetwear
  'gloss-1': p('u025', null, [.5, .5]), 'gloss-2': p('u025', [.55, .6, .7]),  'tie-1': p('u139', null, [.5, .45]), 'tie-2': p('u139', [.5, .28, .72]), 'alley-1': p('u141', null, [.5, .5]), 'alley-2': p('u141', [.5, .4, .46]),  'shadow-1': p('u011', null, [.5, .5]),  'alarm-1': p('u167', null, [.54, .5]), 'dusk-1': p('u008', null, [.5, .55]), 'dusk-2': p('u008', [.5, .62, .66]), 
  'vesper-1': p('u009', null, [.5, .5]), 'vesper-2': p('u009', [.5, .42, .56]),
  // footwear
  'needle-1': p('u198', null, [.55, .5]),  'cut-1': p('u035', null, [.45, .5]), 'stem-1': p('u164', [.44, .74, .5]), 'stem-2': p('u164', null, [.5, .6]), 
  'block-1': p('u099', [.24, .64, .36]), 'loafer-1': p('u182', [.47, .92, .42]), 'stalk-1': p('u059', null, [.2, .5]),
  // bags, accessories
  'bucket-1': p('u201', null, [.5, .6]), 'bucket-2': p('u201', [.5, .8, .62]), 'arm-1': p('u038', null, [.45, .4]), 'arm-2': p('u038', [.55, .4, .42]), 
  'croc-1': p('u147', [.33, .68, .5]), 'glove-2': p('u170', [.72, .55, .5]),
  'mask-1': p('u184', null, [.55, .5]), 'mask-2': p('u184', [.62, .36, .56]), 'halfmoon-1': p('u007', null, [.5, .45]), 'halfmoon-2': p('u007', [.5, .22, .46]), 'amber-1': p('u146', [.44, .26, .56]), 'glove-1': p('u170', null, [.5, .55]), 
  'brim-1': p('u168', null, [.5, .5]), 'brim-2': p('u168', [.52, .3, .7]), 'fringe-1': p('u021', null, [.5, .5]), 'fringe-2': p('u021', [.47, .42, .46]), 'earline-1': p('u118', null, [.68, .5]),
};

/** Corrections before the house grade. `red: 0` stops warm lamplight on skin being read as our red; `lift` opens up a dark picture. */
export const FIX = { u185: { red: 0 }, u186: { red: 0 }, u017: { red: 0 }, u147: { lift: 1.5 }, u009: { lift: 2 }, u011: { lift: 1.5 }, u155: { lift: 1.35 }, u170: { lift: 1.3 }, u182: { lift: 1.15 }, u195: { lift: 1.3 }, u059: {}, u168: { lift: 1.25 } };

/** Editorial pictures keep their own shape. */
export const EDITORIAL = {
  'red-scarf': 'u021', 'liquid': 'u143', 'silhouette': 'u104', 'manta': 'u189', 'blur': 'u154', 'red-cloth': 'u136', 'folds': 'u132', 'stairs': 'u131', 'neon': 'u002', 'tower': 'u173', 'ramp': 'u174', 'interval': 'u111',
  'hat': 'u168', 'alarm': 'u167', 'night': 'u155', 'cape': 'u186', 'crouch': 'u024', 'shadowman': 'u179', 'lunge': 'u164', 'orange': 'u022', 'waves': 'u172', 'rail': 'u178', 'gown': 'u134', 'blur-woman': 'u041', 'glasses': 'u184', 'wall': 'u191',
};
