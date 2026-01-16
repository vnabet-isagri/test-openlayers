import  type Map from 'ol/Map';


export class MapBase {
  protected map?: Map;

  setMap(map: Map) {
    this.map = map;
  }
}
