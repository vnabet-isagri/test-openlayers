import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, viewChild, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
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
import { Style, Stroke, Fill, Text } from 'ol/style';
import Select from 'ol/interaction/Select';
import Draw from 'ol/interaction/Draw';
import Modify from 'ol/interaction/Modify';
import Snap from 'ol/interaction/Snap';
import Overlay from 'ol/Overlay';
import { click } from 'ol/events/condition';
import { getArea } from 'ol/sphere';
import { Polygon } from 'ol/geom';
import proj4 from 'proj4';

/**
 * Composant de gestion de la carte OpenLayers.
 * Affiche des géométries chargées depuis un fichier JSON et gère l'interaction de sélection.
 */
@Component({
  selector: 'app-map22',
  templateUrl: './map.html',
  styleUrl: './map.css',
  standalone: true,
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Map22Component {
  /** Service de communication HTTP pour le chargement des données. */
  private readonly http = inject(HttpClient);

  /** Référence à l'élément HTML conteneur de la carte. */
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /** Référence à l'élément HTML du label de surface. */
  private readonly areaLabelElement = viewChild<ElementRef<HTMLDivElement>>('areaLabel');

  /** Instance de la carte OpenLayers. */
  private map?: Map;

  /** Overlay pour afficher la surface. */
  private areaOverlay?: Overlay;

  /** Couche satellite. */

  private satelliteLayer?: TileLayer;

  /** Couche cartographique (OSM). */
  private osmLayer?: TileLayer;

  /** Indique si la vue satellite est active. */
  protected readonly isSatellite = signal(true);

  /** Indique si le mode dessin est actif. */
  protected readonly isDrawing = signal(false);

  /** Indique si le mode édition (modification) est actif. */
  protected readonly isEditing = signal(false);

  /** Source vectorielle pour les éléments dessinés. */
  private drawSource = new VectorSource();

  /** Interaction de dessin. */
  private drawInteraction?: Draw;

  /** Interaction de modification. */
  private modifyInteraction?: Modify;

  /** Interaction de snap. */
  private snapInteraction?: Snap;

  /** Interaction de sélection. */
  private selectInteraction?: Select;

  /** Élément actuellement sélectionné. */
  protected readonly selectedFeature = signal<any>(null);

  /** Surface de l'élément sélectionné en hectares. */
  protected readonly selectedArea = signal<number | null>(null);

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
        new VectorLayer({
          source: this.drawSource,
          style: new Style({
            fill: new Fill({
              color: 'rgba(255, 255, 255, 0.2)',
            }),
            stroke: new Stroke({
              color: '#ffcc33',
              width: 2,
            }),
          }),
        }),
      ],
      view: new View({
        center: beauvaisCoords,
        zoom: 13,
      }),
    });

    this.areaOverlay = new Overlay({
      element: this.areaLabelElement()?.nativeElement,
      positioning: 'center-center',
      stopEvent: false,
    });
    this.map.addOverlay(this.areaOverlay);

    this.addSelectInteraction();
  }

  /**
   * Alterne entre l'activation et la désactivation de l'outil de modification.
   */
  protected toggleEditing(): void {
    if (!this.map) return;

    this.isEditing.update(active => !active);

    if (this.isEditing()) {
      if (!this.modifyInteraction) {
        // Pour permettre la modification de n'importe quelle forme sélectionnée,
        // on lie l'interaction Modify à la collection de features de l'interaction Select.
        this.modifyInteraction = new Modify({
          features: this.selectInteraction?.getFeatures()
        });

        // Mettre à jour la surface en temps réel pendant la modification
        this.modifyInteraction.on('modifyend', () => {
          const feature = this.selectedFeature();
          if (feature) {
            this.updateAreaLabel(feature);
          }
        });
      }
      this.map.addInteraction(this.modifyInteraction);
    } else {
      if (this.modifyInteraction) {
        this.map.removeInteraction(this.modifyInteraction);
        this.modifyInteraction = undefined;
      }
    }
  }

  /**
   * Active ou désactive le mode dessin.
   */
  protected toggleDrawing(): void {
    if (!this.map) return;

    this.isDrawing.update(active => !active);

    if (this.isDrawing()) {
      // Activer le dessin
      this.drawInteraction = new Draw({
        source: this.drawSource,
        type: 'Polygon',
      });
      this.snapInteraction = new Snap({ source: this.drawSource });

      this.map.addInteraction(this.drawInteraction);
      this.map.addInteraction(this.snapInteraction);

      // Désactiver la sélection pendant le dessin
      if (this.selectInteraction) {
        this.selectInteraction.setActive(false);
      }
    } else {
      // Désactiver le dessin
      if (this.drawInteraction) {
        this.map.removeInteraction(this.drawInteraction);
        this.drawInteraction = undefined;
      }
      if (this.snapInteraction) {
        this.map.removeInteraction(this.snapInteraction);
        this.snapInteraction = undefined;
      }

      // Réactiver la sélection
      if (this.selectInteraction) {
        this.selectInteraction.setActive(true);
      }
    }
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

    this.selectInteraction = new Select({
      condition: click,
      style: selectStyle,
    });

    this.selectInteraction.on('select', (e) => {
      const selectedFeatures = e.selected;
      if (selectedFeatures.length > 0) {
        const feature = selectedFeatures[0];
        this.selectedFeature.set(feature);
        this.updateAreaLabel(feature);
        console.log('ID de la forme sélectionnée:', this.selectedFeature().getId());
      } else {
        this.selectedFeature.set(null);
        this.selectedArea.set(null);
        this.areaOverlay?.setPosition(undefined);
      }
    });

    this.map.addInteraction(this.selectInteraction);
  }

  /**
   * Supprime la forme actuellement sélectionnée de la carte.
   */
  protected deleteSelectedFeature(): void {
    const feature = this.selectedFeature();
    if (!feature || !this.map) return;

    // Parcourir toutes les couches pour trouver celle qui contient la forme
    this.map.getLayers().forEach((layer) => {
      if (layer instanceof VectorLayer) {
        const source = layer.getSource();
        if (source && source.hasFeature(feature)) {
          source.removeFeature(feature);
        }
      }
    });

    // Désélectionner et mettre à jour le signal
    if (this.selectInteraction) {
      this.selectInteraction.getFeatures().clear();
    }
    this.selectedFeature.set(null);
    this.selectedArea.set(null);
    this.areaOverlay?.setPosition(undefined);
  }

  /**
   * Met à jour la surface affichée et la position du label pour une feature donnée.
   */
  private updateAreaLabel(feature: any): void {
    const geometry = feature.getGeometry();
    if (geometry instanceof Polygon) {
      // Calcul de la surface en hectares (1 ha = 10,000 m²)
      const areaInSqMeters = getArea(geometry);
      const areaInHectares = areaInSqMeters / 10000;
      this.selectedArea.set(areaInHectares);

      // Positionnement au centre de la géométrie
      const center = geometry.getInteriorPoint().getCoordinates();
      this.areaOverlay?.setPosition(center);
    } else {
      this.selectedArea.set(null);
      this.areaOverlay?.setPosition(undefined);
    }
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
          style: this.defaultStyle,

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
