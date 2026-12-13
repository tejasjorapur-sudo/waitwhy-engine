// writes flaw_meta.json: cuts and planned pops, from the same beats the animation uses
import { writeFileSync } from "fs";
import { CUTS, B, BURST } from "./layout";
const planned: [number, number][] = [[0, 6], [BURST.fire - 2, BURST.fire + 60], [B.dabs - 2, B.dabs + 60], [B.peelOff - 30, B.peelOff + 20],
  [B.free - 12, B.free + 140], [1708, 1800], [B.touch - 4, B.spring + 8]];
writeFileSync(new URL("./flaw_meta.json", import.meta.url), JSON.stringify({ shots: [{ a: 0 }, ...CUTS.map((a) => ({ a }))], planned }, null, 1));
console.log("planned", planned);
