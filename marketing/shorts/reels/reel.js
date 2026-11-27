// One of the reels, named in the address: reel.html?family, ?club or ?team.
import { play } from '../story/engine.js';

const name = location.search.slice(1);
const json = async (url) => (await fetch(url)).json();
import(`./${name}.js`)
  .then(({ PARTS }) => play(PARTS, async () => ({ timeline: await json(`${name}/out/timeline.json`) })))
  .catch((error) => { window.failed = String(error.stack ?? error); });
