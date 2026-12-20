# hearthis.at Embed

Cleans up embedded hearthis.at players, on MixesDB and on any other website.

- **Runs on:** hearthis.at – embedded players (`app.hearthis.at/embed/...`), wherever they are embedded
- **Install:** [script.user.js](https://raw.githubusercontent.com/Subfader/Mixes-userscripts/refs/heads/main/hearthis.at_Embed/script.user.js)

## Features

### No overlay on pause

hearthis.at covers the embedded player with a "Mehr von diesem Künstler streamen" (Stream more
from this artist) overlay every time it is paused, which has to be closed with "Zurück zu diesem
Sound" before the player can be used again. The overlay is hidden, so the player stays usable
after a pause.

## Known limitations

- Works only where the userscript manager runs in iframes (Tampermonkey and Violentmonkey do by
  default).
