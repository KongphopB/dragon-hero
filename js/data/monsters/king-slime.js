// King Slime puppet (stage 1) and the small slime used in beat 4.
// Parts: js/data/monster-parts.js (tools/monsters/build_monsters.py). Shape of this file: js/stage/puppet.js.
// Keys are [t, rot°, dx, dy, sx, sy]. rot is clockwise on screen; an arm hangs down at 0 and points left at 90.
// The slime faces left (the hero stands on the left).
window.DH = window.DH || {};
window.DH.MONSTERS = window.DH.MONSTERS || {};

window.DH.MONSTERS.king_slime = {
  parts: {
    body:  { src: "slime_body",  pivot: [32, 58], parent: null,   at: [0, 0],     z: 2 },
    arm_l: { src: "slime_arm_l", pivot: [32, 32], parent: "body", at: [-19, -18], z: 1 },
    arm_r: { src: "slime_arm_r", pivot: [32, 32], parent: "body", at: [19, -18],  z: 1 },
    shine: { src: "slime_shine", pivot: [32, 32], parent: "body", at: [-11, -30], z: 3 },
    eye_l: { src: "slime_eye_l", pivot: [32, 33], parent: "body", at: [-9, -22],  z: 4 },
    eye_r: { src: "slime_eye_r", pivot: [32, 33], parent: "body", at: [7, -22],   z: 4 },
    mouth: { src: "slime_mouth", pivot: [32, 32], parent: "body", at: [-1, -11],  z: 4 },
    crown: { src: "slime_crown", pivot: [32, 28], parent: "body", at: [0, -35],   z: 5 }
  },
  poses: {
    // bouncy royal breathing: gelatinous squash & stretch, crown bobbing, arms resting out slightly
    idle: { dur: 1.2, loop: true, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.6, 0, 0, 0, 1.06, 0.94], [1.2, 0, 0, 0, 1, 1]],
      arm_l: [[0, 32], [0.6, 20], [1.2, 32]],
      arm_r: [[0, -30], [0.6, -18], [1.2, -30]],
      crown: [[0, -1, 0, 0], [0.6, 2, 0, 1.5], [1.2, -1, 0, 0]],
      mouth: [[0, 0, 0, 0, 1, 1], [0.6, 0, 0, 0.6, 1.05, 0.94], [1.2, 0, 0, 0, 1, 1]]
    } },
    // rears back, then flings the left arm forward (a goo thread / goo ball comes out of the hand)
    shoot_thread: { dur: 0.8, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.3, 4, 4, 0, 0.92, 1.08], [0.5, -3, -4, 0, 1.1, 0.92], [0.8, 0, 0, 0, 1, 1]],
      arm_l: [[0, 30], [0.3, 52], [0.5, 98, -4, -3, 1.05, 1.25], [0.8, 92, -3, -2, 1, 1.18]],
      arm_r: [[0, -28], [0.5, -45], [0.8, -24]],
      crown: [[0, 0], [0.3, 6, 1, -1], [0.5, -6, -1, 1], [0.8, 0]]
    } },
    // leans back hauling on the thread (loops while pulling)
    pull: { dur: 0.8, loop: true, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.4, -7, 3, 0, 0.95, 1.05], [0.8, 0, 0, 0, 1, 1]],
      arm_l: [[0, 92, -3, -2, 1, 1.2], [0.4, 76, 1, -1, 1, 1.1], [0.8, 92, -3, -2, 1, 1.2]],
      arm_r: [[0, -24], [0.4, -46], [0.8, -24]],
      crown: [[0, -2], [0.4, -9, 1, 0], [0.8, -2]]
    } },
    // overarm throw with the right arm
    throw: { dur: 0.7, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.3, 6, 2, 0, 0.95, 1.05], [0.5, -6, -3, 0, 1.08, 0.94], [0.7, 0, 0, 0, 1, 1]],
      arm_r: [[0, -24], [0.3, -145], [0.5, 60], [0.7, 30]]
    } },
    // jumps and slams the ground
    slam: { dur: 0.9, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.2, 0, 0, 0, 1.15, 0.85], [0.45, 0, 0, -24, 0.9, 1.1], [0.7, 0, 0, 0, 1.25, 0.75], [0.9, 0, 0, 0, 1, 1]],
      arm_l: [[0, 30], [0.45, 150], [0.7, 45], [0.9, 30]],
      arm_r: [[0, -30], [0.45, -150], [0.7, -45], [0.9, -30]],
      crown: [[0, 0, 0, 0], [0.45, 0, 0, -5], [0.7, 4, 0, 2], [0.9, 0, 0, 0]]
    } },
    // knocked back, eyes squeezed, crown rattled
    hurt: { dur: 0.5, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.1, -6, 6, 0, 0.86, 1.12], [0.3, 4, -2, 0, 1.08, 0.92], [0.5, 0, 0, 0, 1, 1]],
      eye_l: [[0, 0, 0, 0, 1, 1], [0.1, 0, 0, 0, 1.2, 0.25], [0.4, 0, 0, 0, 1.2, 0.25], [0.5, 0, 0, 0, 1, 1]],
      eye_r: [[0, 0, 0, 0, 1, 1], [0.1, 0, 0, 0, 1.2, 0.25], [0.4, 0, 0, 0, 1.2, 0.25], [0.5, 0, 0, 0, 1, 1]],
      crown: [[0, 0, 0, 0], [0.15, 16, 3, -7], [0.35, -8, -1, -2], [0.5, 0, 0, 0]]
    } },
    // melts down, the crown tumbles off
    fall: { dur: 1.0, keys: {
      body:  [[0, 0, 0, 0, 1, 1], [0.3, 0, 0, -6, 0.9, 1.1], [1.0, 0, 0, 0, 1.48, 0.35]],
      crown: [[0, 0, 0, 0], [0.5, -40, -12, -14], [1.0, -95, -26, 38]],
      eye_l: [[0, 0, 0, 0, 1, 1], [1.0, 0, 0, 0, 1.2, 0.2]],
      eye_r: [[0, 0, 0, 0, 1, 1], [1.0, 0, 0, 0, 1.2, 0.2]],
      arm_l: [[0, 30], [1.0, 75, -4, 4]],
      arm_r: [[0, -30], [1.0, -75, 4, 4]]
    } }
  }
};

window.DH.MONSTERS.mini_slime = {
  parts: {
    body: { src: "mini_slime", pivot: [32, 56], parent: null, at: [0, 0], z: 1 }
  },
  poses: {
    idle: { dur: 1.0, loop: true, keys: { body: [[0, 0, 0, 0, 1, 1], [0.5, 0, 0, 0, 1.08, 0.92], [1.0, 0, 0, 0, 1, 1]] } },
    // hanging from a thread: stretched a little, swaying
    hang: { dur: 1.4, loop: true, keys: { body: [[0, -5, 0, 0, 0.94, 1.1], [0.7, 5, 0, 0, 0.94, 1.1], [1.4, -5, 0, 0, 0.94, 1.1]] } },
    // falling: stretched long
    drop: { dur: 0.4, keys: { body: [[0, 0, 0, 0, 0.94, 1.1], [0.4, 0, 0, 0, 0.8, 1.3]] } }
  }
};
