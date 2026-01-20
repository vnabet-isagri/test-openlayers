import {inject, Injectable, signal} from '@angular/core';
import {Layer} from 'ol/layer';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import {Fill, Stroke, Style} from 'ol/style';
import {Map as MapService} from './map';



@Injectable({
  providedIn: 'root',
})
export class Layers {

  // Injection de la map
  readonly #map = inject(MapService).map;

  //Style par défaut des géométries (contour rouge, fond semi-transparent). */
  readonly #defaultStyle = new Style({
    stroke: new Stroke({
      color: 'red',
      width: 2,
    }),
    fill: new Fill({
      color: 'rgba(255, 0, 0, 0.3)',
    }),
  });

  // Liste des couches de la carte
  readonly #layers = signal(new Map<string, Layer>());
  readonly layers = this.#layers.asReadonly();

  register(layer: Layer) {
    this.#layers.update(layers => layers.set(layer.get('id'), layer));
  }

  get<T>(id: string) {
    return this.#layers().get(id) as T || null;
  }

  createVectorLayer(id: string, source?: VectorSource) {
    let layer = this.get(id) as VectorLayer;

    if(!layer) {
      layer = new VectorLayer({
        source: source || new VectorSource(),
        style: this.#defaultStyle
      });
      layer.set('id', id);
      this.register(layer);
      this.#map()?.addLayer(layer);
    }
    return layer;
  }

  centerView(id: string) {
    const layer = this.get<Layer>(id);
    if(layer && layer instanceof VectorLayer) {
      const source = layer.getSource();
      if(source) {
        const extent = source.getExtent();
        if (extent && extent[0] !== Infinity) {
          this.#map()?.getView().fit(extent, {
            padding: [50, 50, 50, 50],
            maxZoom: 18
          });
        }
      }
    }
  }
}
