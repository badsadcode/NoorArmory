/**
 * Resting places on a character's body, for AvatarLab's sockets. There the hip sockets have +Y up and +Z pointing away
 * from the body, and the back sockets +Y up and +Z pointing backwards. The result is the offset (metres) and rotation
 * (Euler XYZ, degrees) of the weapon in the socket's frame: the same numbers AvatarLab's item settings take.
 */
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Hold, Vec } from './types';

export interface Carry { offset: Vec; rot: Vec }
const D = Math.PI / 180;
export function carryPose(socket: string, hold: Hold, length: number): Carry {
  const left = socket.includes('_l_'), gun = hold === 'gun' || hold === 'pistol';
  // where the weapon's own axes go in the socket frame: `up` = weapon +Y, `fwd` = weapon +Z. x follows.
  const basis = (up: Vector3, fwd: Vector3) => new Matrix4().makeBasis(up.clone().cross(fwd), up, fwd), v = (x: number, y: number, z: number) => new Vector3(x, y, z).normalize();
  let m: Matrix4, offset: Vec;
  if (socket.startsWith('hip')) {
    const front = left ? -1 : 1; // the character's front is -x on the left hip and +x on the right
    if (gun) { m = basis(v(-front, 0, 0), v(0, -1, 0)); offset = [0, 0.04, 0.035]; }
    else { const dn = v(-front * 0.42, -1, 0); m = basis(dn, v(front, -0.42, 0)); offset = [front * 0.03, 0.06, 0.04]; }
  } else {
    const s = left ? -1 : 1, lean = v(s * 0.55, 1, 0); // slung across the back, grip towards the right shoulder
    if (gun) { m = basis(v(s * lean.y, -s * lean.x, 0), lean.clone().negate()); offset = [s * -0.04, 0.1, 0.055]; }
    else if (hold === 'bow') { m = basis(lean, v(-lean.y, lean.x, 0)); offset = [0, 0, 0.07]; }
    else if (length > 1.4) { m = basis(lean, v(-lean.y, lean.x, 0)); offset = [s * -0.06, -0.12, 0.05]; } // spears and staves: head up, clear of the ground
    else { m = basis(lean.clone().negate(), v(-lean.y, lean.x, 0)); offset = [s * 0.1, 0.24, 0.05]; }
  }
  const e = new Euler().setFromQuaternion(new Quaternion().setFromRotationMatrix(m), 'XYZ'), r = (x: number) => Math.round(x / D * 10) / 10;
  return { offset, rot: [r(e.x), r(e.y), r(e.z)] };
}
