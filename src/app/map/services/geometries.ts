import {inject, Injectable} from '@angular/core';
import {GeometryType} from '../models';
import WKB from 'ol/format/WKB';
import {Layers} from './layers';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import {Feature} from 'ol';
import {Geometry} from 'ol/geom';
import {Map as MapService} from './map';


@Injectable({
  providedIn: 'root',
})
export class Geometries {

  // Injection de la map
  readonly #map = inject(MapService).map

  // Service de gestion des couches de la carte
  readonly #layers = inject(Layers)

  add(geometries: GeometryType[] | GeometryType) {

    const geos = Array.isArray(geometries) ? geometries : [geometries];

    // on sépare les géometries par objectKindId
    const groupedGeometries = geos.reduce((acc, geo) => {
      const kindId = geo.objectKindId;
      if (!acc[kindId]) {
        acc[kindId] = [];
      }
      acc[kindId].push(geo);
      return acc;
    }, {} as Record<string, GeometryType[]>);

    // on ajoute les géometries par groupe objectKindId (layer)
    for (const kindId in groupedGeometries) {
      this.#add(kindId, groupedGeometries[kindId]);
    }
  }

  #add(kindId: string, geometries: GeometryType[]) {
    const features = this.#getFeatures(geometries);
    this.#addToLayer(kindId, features);
  }

  #addToLayer(id:string, features: Feature<Geometry>[]) {
    const layer = this.#layers.get<VectorLayer>(id);
    if(layer) {
      layer.getSource()?.addFeatures(features);
    } else {
      const source =  new VectorSource({
        features: features
      });
      this.#layers.createVectorLayer(id, source);
    }
  }

  #getFeatures(geometries: GeometryType[]) {
    const wkbFormat = new WKB();
    return geometries.map(geometry => {
      try {
        // Décodage du Base64 en Uint8Array (le format WKB attend du binaire)
        const binaryString = atob(geometry.wkb);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const feature = wkbFormat.readFeature(bytes, {
          dataProjection: geometry.srsId,
          featureProjection: this.#map()!.getView().getProjection(),
        });
        feature.setId(geometry.id);
        return feature;
      } catch (e) {
        console.error(`Erreur sur la géométrie ${geometry.id}:`, e);
        return null;
      }
    }).filter(f => f !== null);
  }
}
