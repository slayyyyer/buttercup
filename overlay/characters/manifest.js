/* global globalThis */
(function manifestModule(root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BUTTERCUP_MANIFEST = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function buildManifest() {
  'use strict';

  // The poses with arms or a prop behind her clothes, and the rest. Every pose
  // has a drawing in front of them.
  const BEHIND = ['idle', 'typingLeft', 'typingRight', 'wave', 'gardening', 'tapping', 'celebrate'];
  const POSES = [...BEHIND, 'happy', 'sleepy', 'reading', 'tea', 'flustered', 'squish', 'waiting', 'thinking'];

  // What she is drawn from in one outfit. Her hair and her sleeves change with
  // what she wears, so each outfit has a set of its own. `shadow` is the
  // eyeshadow she wears with it, and `lips` the color of her lips, each dark
  // and light, if not her everyday pink.
  function drawings(outfit, shadow = null, lips = null) {
    const files = (poses, suffix = '') => Object.fromEntries(poses.map((pose) => [pose, `buttercup/${outfit}/poses/${pose}${suffix}.svg`]));
    const poses = files(BEHIND);
    const posesFront = files(POSES, '-front');
    return {
      base: `buttercup/${outfit}/base.svg`,
      body: `buttercup/${outfit}/body.svg`,
      hair: `buttercup/${outfit}/hair.svg`,
      // A stretch is the celebration's arms, without the confetti.
      poses: { ...poses, stretch: poses.celebrate },
      posesFront: { ...posesFront, stretch: posesFront.celebrate },
      shadow,
      lips,
    };
  }

  return {
    version: 2,
    characters: [
      {
        id: 'buttercup',
        name: 'Buttercup',
        tagline: 'A little painter who keeps you company while you build.',
        // Her art comes from scripts/buttercup-art (npm run art:buttercup). These boxes
        // are in its drawings' pixels, from their top left corner; `face` and
        // `headBox` are a centre and a size.
        size: { width: 552, height: 690 },
        head: 'buttercup/head.svg',
        wardrobe: {
          studio: drawings('studio', ['#7cc4f2', '#bfe4fb']),
          'cherry-dress': drawings('cherry-dress'),
          'midnight-rose': drawings('midnight-rose', ['#cf5fd6', '#f3b2f2'], ['#b3265f', '#dd5f95']),
          'snow-day': drawings('snow-day', ['#8fb4ee', '#d5e4ff']),
          'garden-day': drawings('garden-day', ['#8ccf97', '#d6f2cf']),
          'roller-rink': drawings('roller-rink', ['#41c7bd', '#b5f1e8'], ['#d8433f', '#ff8a7a']),
          'starry-night': drawings('starry-night', ['#5a74e6', '#c3d0ff']),
          'fairy-tale': drawings('fairy-tale', ['#b98be6', '#e9d6fc']),
          mermaid: drawings('mermaid', ['#3fbfc4', '#b9f3ec'], ['#e0566a', '#ff97a0']),
          'pajama-party': drawings('pajama-party', ['#a9a2f0', '#e2defe']),
          'rock-show': drawings('rock-show', ['#8a4a9c', '#eaa9df'], ['#a81f5c', '#e0558f']),
          'love-letter': drawings('love-letter', ['#d87992', '#f1a7b5']),
          'puddle-jumper': drawings('puddle-jumper', ['#53a9cc', '#c6edfb']),
          'tea-garden': drawings('tea-garden', ['#c76480', '#f0a7b7']),
          'bluebell-check': drawings('bluebell-check', ['#638dc5', '#a6c8ee']),
          'lemon-drop': drawings('lemon-drop', ['#e9b641', '#ffe88e']),
          'lavender-moon': drawings('lavender-moon', ['#51427d', '#cdb5ec']),
          'peach-ruffle': drawings('peach-ruffle', ['#ce6d75', '#f6b3a5']),
          'mint-twirl': drawings('mint-twirl', ['#cc6e99', '#c7e9d5']),
          rosewater: drawings('rosewater', ['#a83d61', '#f0bd6b']),
          'daisy-sunshine': drawings('daisy-sunshine', ['#e2a935', '#a5dfd2']),
          'cocoa-bow': drawings('cocoa-bow', ['#855142', '#ed9cb4']),
          cloudberry: drawings('cloudberry', ['#745eaa', '#acdff4']),
          'star-sprinkle': drawings('star-sprinkle', ['#343a73', '#f3a9cb']),
          'strawberry-picnic': drawings('strawberry-picnic', ['#be3d58', '#d5e9bd']),
          'ribbon-parade': drawings('ribbon-parade', ['#5da8c7', '#f7cdbd']),
          'poppy-patch': drawings('poppy-patch', ['#cc554f', '#c6d8ac']),
          'pearl-ball': drawings('pearl-ball', ['#927bc2', '#c2d9ee']),
          'swan-lake': drawings('swan-lake', ['#c7c8df', '#b9dfed']),
          'sugarplum-tutu': drawings('sugarplum-tutu', ['#86499c', '#eac8ed']),
          'apricot-bloom': drawings('apricot-bloom', ['#d77c70', '#ffd7ae']),
          'berry-cobbler': drawings('berry-cobbler', ['#4c3b6c', '#f1dfd0']),
          'cupcake-cotton': drawings('cupcake-cotton', ['#cc6f9e', '#d9d7f6']),
          'garden-party': drawings('garden-party', ['#4d8c69', '#f1e5c8']),
          'bunny-biscuit': drawings('bunny-biscuit', ['#e88fb4', '#f5d9c6']),
          'cloud-pudding': drawings('cloud-pudding', ['#b7a0dd', '#b9e2f1']),
          'rose-macaroon': drawings('rose-macaroon', ['#ad68a0', '#f3c4cf']),
          'petal-princess': drawings('petal-princess', ['#df7e82', '#d9c1ee']),
          'honey-bow': drawings('honey-bow', ['#df89ad', '#f4d576']),
          'lilac-lullaby': drawings('lilac-lullaby', ['#7663aa', '#e5c9ed']),
          'mint-teacake': drawings('mint-teacake', ['#7fbd91', '#e9e3c8']),
          'peachy-pearls': drawings('peachy-pearls', ['#e7cbbf', '#f5c9a7']),
          'cherry-sundae': drawings('cherry-sundae', ['#f1a2bb', '#b9e4d0']),
          'sugar-plum-ruffle': drawings('sugar-plum-ruffle', ['#7c5a9c', '#efd2d8']),
          'strawberry-milk': drawings('strawberry-milk', ['#ef99b5', '#c7ead2']),
          'swan-princess': drawings('swan-princess', ['#e9e3ed', '#c0dff1']),
          'pocketful-posies': drawings('pocketful-posies', ['#7fb77f', '#eadfc5']),
          'clementine-bow': drawings('clementine-bow', ['#f0bb5d', '#f6c99e']),
          'seashell-sugar': drawings('seashell-sugar', ['#f19b90', '#b3e2d9']),
          'poppy-parade': drawings('poppy-parade', ['#da6d68', '#f1dd8c']),
          'cotton-candy-day': drawings('cotton-candy-day', ['#8fc2e4', '#e8bfdc']),
          'plum-petal': drawings('plum-petal', ['#795a99', '#e8c4ce']),
          'daisy-dreamer': drawings('daisy-dreamer', ['#a4cee4', '#f0c6d4']),
          'candy-shoppe': drawings('candy-shoppe', ['#df87b2', '#f2dc85']),
          'static-star': drawings('static-star', ['#191827', '#f14eae']),
          'electric-heart': drawings('electric-heart', ['#141321', '#f26dc4']),
          'checkered-chaos': drawings('checkered-chaos', ['#e639a2', '#887de1']),
          'midnight-melody': drawings('midnight-melody', ['#18182c', '#9a76d0']),
          'neon-vamp': drawings('neon-vamp', ['#8e203f', '#302137']),
          'scene-sweetheart': drawings('scene-sweetheart', ['#171624', '#f49acb']),
          'punk-picnic': drawings('punk-picnic', ['#171725', '#8bb87f']),
          'moon-bunny': drawings('moon-bunny', ['#201b35', '#f179bf']),
          'glitter-grunge': drawings('glitter-grunge', ['#191921', '#8d83b8']),
          'velvet-rose': drawings('velvet-rose', ['#702441', '#392030']),
        },
        // Where overlay/pixel-face.js paints her features.
        face: { x: 276, y: 280.6, width: 166.7, height: 115.4 },
        // Her face and the hair round it, without her bun; state effects sit
        // around it.
        headBox: { x: 276, y: 236, width: 260, height: 240 },
        // Her fingertip as she taps the glass, and the mouth of the tube of
        // paint she squeezes.
        tap: { x: 398, y: 320 },
        paint: { x: 276, y: 398 },
        themes: ['plum', 'rose', 'lavender', 'mint', 'sky', 'butter', 'midnight'],
        defaultLook: { outfit: 'studio', theme: 'plum' },
        supportedPoses: POSES,
      },
    ],
  };
});
