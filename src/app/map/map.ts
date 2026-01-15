import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, viewChild, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import XYZ from 'ol/source/XYZ';
import { fromLonLat } from 'ol/proj';
import { register } from 'ol/proj/proj4';
import WKB from 'ol/format/WKB';
import { Style, Stroke, Fill } from 'ol/style';
import Select from 'ol/interaction/Select';
import { click } from 'ol/events/condition';
import proj4 from 'proj4';

/**
 * Composant de gestion de la carte OpenLayers.
 * Affiche des géométries chargées depuis un fichier JSON et gère l'interaction de sélection.
 */
@Component({
  selector: 'app-map',
  templateUrl: './map.html',
  styleUrl: './map.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent {
  /** Service de communication HTTP pour le chargement des données. */
  private readonly http = inject(HttpClient);

  /** Référence à l'élément HTML conteneur de la carte. */
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /** Instance de la carte OpenLayers. */
  private map?: Map;

  /** Couche satellite. */
  private satelliteLayer?: TileLayer;

  /** Couche cartographique (OSM). */
  private osmLayer?: TileLayer;

  /** Indique si la vue satellite est active. */
  protected readonly isSatellite = signal(true);

  /** Motif de hachures utilisé pour le style de sélection. */
  private hatchPattern?: CanvasPattern;

  /** Style par défaut des géométries (contour rouge, fond semi-transparent). */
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
    // Définition de la projection Lambert 93 pour la France
    proj4.defs('IGNF:LAMB93', '+proj=lcc +lat_1=49 +lat_2=44 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
    register(proj4);

    // Initialisation de la carte après le rendu pour garantir la disponibilité du DOM
    afterNextRender(() => {
      this.initMap();
      this.loadGeometries();
    });
  }

  /**
   * Initialise l'instance de la carte, les couches de base et les interactions.
   */
  private initMap(): void {
    this.createHatchPattern();

    // Coordonnées de Beauvais : 2.0833, 49.4333
    const beauvaisCoords = fromLonLat([2.0833, 49.4333]);

    this.osmLayer = new TileLayer({
      source: new OSM(),
      visible: false,
    });

    this.satelliteLayer = new TileLayer({
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attributions: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EBP, and the GIS User Community',
      }),
      visible: true,
    });

    this.map = new Map({
      target: this.mapElement().nativeElement,
      layers: [
        this.satelliteLayer,
        this.osmLayer,
      ],
      view: new View({
        center: beauvaisCoords,
        zoom: 13,
      }),
    });

    this.addSelectInteraction();
  }

  /**
   * Crée un motif de hachures dynamiquement via un Canvas pour le style de sélection.
   */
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

  /**
   * Ajoute une interaction de sélection par clic sur la carte.
   * Affiche l'ID de la forme sélectionnée dans la console.
   */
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

  /**
   * Alterne entre la vue satellite et la vue cartographique.
   */
  protected toggleBaseLayer(): void {
    this.isSatellite.update((active: boolean) => !active);
    const satelliteActive = this.isSatellite();

    if (this.satelliteLayer) {
      this.satelliteLayer.setVisible(satelliteActive);
    }
    if (this.osmLayer) {
      this.osmLayer.setVisible(!satelliteActive);
    }
  }

  /**
   * Charge les géométries depuis le fichier JSON, les décode et les ajoute à la carte.
   * Adapte automatiquement la vue pour englober toutes les formes chargées.
   */
  private loadGeometries(): void {
    this.http.get<{ results: any[] }>('data/geometries.json').subscribe({
      next: (data) => {
        if (!this.map) return;

        const wkbFormat = new WKB();
        const features = data.results.map(res => {
          try {
            // Décodage du Base64 en Uint8Array (le format WKB attend du binaire)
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

        // Ajustement de la vue pour centrer les données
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
