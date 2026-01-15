import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, viewChild, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import { fromLonLat } from 'ol/proj';
import { register } from 'ol/proj/proj4';
import WKB from 'ol/format/WKB';
import { Style, Stroke, Fill } from 'ol/style';
import Select from 'ol/interaction/Select';
import { click } from 'ol/events/condition';
import proj4 from 'proj4';

@Component({
  selector: 'app-map',
  templateUrl: './map.html',
  styleUrl: './map.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent {
  private readonly http = inject(HttpClient);
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');
  private map?: Map;
  private hatchPattern?: CanvasPattern;

  private readonly defaultStyle = new Style({
    stroke: new Stroke({
      color: 'red',
      width: 2,
    }),
    fill: new Fill({
      color: 'rgba(255, 0, 0, 0.3)',
    }),
  });

  constructor() {
    // Définition de Lambert 93
    proj4.defs('IGNF:LAMB93', '+proj=lcc +lat_1=49 +lat_2=44 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
    register(proj4);

    afterNextRender(() => {
      this.initMap();
      this.loadGeometries();
    });
  }

  private initMap(): void {
    this.createHatchPattern();

    // Coordonnées de Beauvais : 2.0833, 49.4333
    const beauvaisCoords = fromLonLat([2.0833, 49.4333]);

    this.map = new Map({
      target: this.mapElement().nativeElement,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
      ],
      view: new View({
        center: beauvaisCoords,
        zoom: 13,
      }),
    });

    this.addSelectInteraction();
  }

  private createHatchPattern(): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = 8;
      canvas.height = 8;
      context.strokeStyle = 'rgba(255, 0, 0, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, 8);
      context.lineTo(8, 0);
      context.stroke();
      this.hatchPattern = context.createPattern(canvas, 'repeat') || undefined;
    }
  }

  private addSelectInteraction(): void {
    if (!this.map) return;

    const selectStyle = new Style({
      stroke: new Stroke({
        color: 'red',
        width: 3,
      }),
      fill: new Fill({
        color: this.hatchPattern || 'rgba(255, 0, 0, 0.5)',
      }),
    });

    const select = new Select({
      condition: click,
      style: selectStyle,
    });

    select.on('select', (e) => {
      const selectedFeatures = e.selected;
      if (selectedFeatures.length > 0) {
        const feature = selectedFeatures[0];
        console.log('ID de la forme sélectionnée:', feature.getId());
      }
    });

    this.map.addInteraction(select);
  }

  private loadGeometries(): void {
    this.http.get<{ results: any[] }>('data/geometries.json').subscribe({
      next: (data) => {
        if (!this.map) return;

        const wkbFormat = new WKB();
        const features = data.results.map(res => {
          try {
            // Décodage du Base64 en Uint8Array
            const binaryString = atob(res.wkb);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }

            const feature = wkbFormat.readFeature(bytes, {
              dataProjection: 'IGNF:LAMB93',
              featureProjection: this.map!.getView().getProjection()
            });
            feature.setId(res.id);
            return feature;
          } catch (e) {
            console.error(`Erreur sur la géométrie ${res.id}:`, e);
            return null;
          }
        }).filter(f => f !== null);

        const vectorSource = new VectorSource({
          features: features
        });

        const vectorLayer = new VectorLayer({
          source: vectorSource,
          style: this.defaultStyle
        });

        this.map.addLayer(vectorLayer);

        const extent = vectorSource.getExtent();
        if (extent && extent[0] !== Infinity) {
          this.map.getView().fit(extent, {
            padding: [50, 50, 50, 50],
            maxZoom: 18
          });
        }
      },
      error: (err) => console.error('Erreur lors du chargement des géométries', err)
    });
  }
}
