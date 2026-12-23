// A separate stream keeps names and portraits independent of gameplay attributes.
export const pools = {
  first:
    "Luisa Jonas Paula Paul Emma Karl Leonie Ben Clara Jule Lena Anja Tom Tim Jan Mila Felix Hanna Anne Ida Anton Finn Julia Robert Theo Lea Elke Ralf Eva Fritz".split(
      " ",
    ),
  last: "Bauer König Berg Schuster Bär Winter Koch Schmidt Ebert Fischer Albrecht Peters Kühn Neumann Wolf Kurz Wagner Becker Hoffmann Richter Kern Lang Sommer Hahn Jäger Stein Heinrich Schulz Krüger Klein".split(
    " ",
  ),
  otherFirst:
    "Ayşe Luca Miguel Fatima Sofia Daria Amir Noa Kenji Anouk Elias Naomi Leila Alba".split(
      " ",
    ),
  otherLast:
    "Kaya Novak García Rossi Costa Nowak Kim Laurent Singh Chen Yılmaz Silva Haddad Müller".split(
      " ",
    ),
};
export function mix(x: number) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
export function identity(
  seed: number,
  id: number,
  party: number,
  used: Set<string>,
) {
  const face = mix(seed + id * 173);
  const local = party === 0 || party === 5;
  const a = local ? pools.first : pools.first.concat(pools.otherFirst);
  const b = local ? pools.last : pools.last.concat(pools.otherLast);
  const index = mix(face + 49);
  for (let j = 0; j < a.length * b.length; j++) {
    const k = (index + j) % (a.length * b.length);
    const name = a[k % a.length] + " " + b[Math.floor(k / a.length)];
    if (!used.has(name)) {
      used.add(name);
      return { name, face };
    }
  }
  throw Error("Namenspool erschöpft");
}
