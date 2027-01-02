// The add panel of Borders: search OpenStreetMap, draw, or import a file. the buttons call panel.commands.js.
import { SearchField } from '../../../view/SearchField.jsx';
import { close, drawArea, drawLine, onEnter, pickFile, search, takeFile } from '../panel.commands.js';
import { Message } from './Message.jsx';
import { SearchResults } from './SearchResults.jsx';

export const AddBorders = () => (
  <>
      <div class="bd-headcard"><h3>Add a border</h3><p class="mr-hint">Find it on OpenStreetMap, draw it, or import a file.</p>
        <div class="bd-find" onKeyDown={(e) => e.target.id === 'shGeoQ' && onEnter(search)(e)}><SearchField id="shGeoQ" placeholder="Country, region, district…" label="Search OpenStreetMap" /><button type="button" class="btn btn-primary" data-shadd="search" onClick={search}>Search</button></div></div>
      <h4 class="mr-cap">Results</h4><div id="shGeoRes" class="bd-results">
<SearchResults />
</div>
      <h4 class="mr-cap">Or draw it</h4>
      <div class="bd-seg" role="group" aria-label="Draw it"><button type="button" class="btn" data-shadd="drawarea" onClick={drawArea} title="Draw an area" aria-label="Draw an area"><svg class="mr-i" aria-hidden="true"><use href="#mr-hex"/></svg></button><button type="button" class="ex-ib" data-shadd="drawline" onClick={drawLine} title="Draw a line" aria-label="Draw a line"><svg class="ex-i" aria-hidden="true"><use href="#mr-pencil"/></svg></button><button type="button" class="btn" data-shadd="import" onClick={pickFile} title="Import a GeoJSON file" aria-label="Import a GeoJSON file"><svg class="mr-i" aria-hidden="true"><use href="#mr-upload"/></svg></button></div>
      <input type="file" id="shFile" onChange={(e) => takeFile(e.target)} accept=".geojson,.json,application/geo+json,application/json" hidden />
      <p class="mr-hint">Draw an area, a line, or import a GeoJSON file.</p>
      <p class="mr-hint">Outlines from OpenStreetMap are © OpenStreetMap contributors (ODbL) and are marked as such. Big outlines are simplified. {'A file can hold up to 100 shapes.'}</p>
      <Message class="mr-err" role="alert" />
      <div class="ahm-pin"><button type="button" class="btn btn-ghost text-primary" data-shadd="closeadd" onClick={close}>Close</button></div></>
);
